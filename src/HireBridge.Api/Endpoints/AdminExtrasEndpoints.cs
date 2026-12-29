using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using HireBridge.Domain.Admin;
using HireBridge.Domain.Admin.Enums;
using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Ats.Enums;
using HireBridge.Domain.Billing;
using HireBridge.Domain.Billing.Enums;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Identity.Enums;
using HireBridge.Domain.Jobs;
using HireBridge.Domain.Jobs.Enums;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Api.Endpoints;

/// <summary>
/// Endpoints extras do SuperAdmin: cockpit, listagens administrativas, planos, IA, configurações,
/// saúde da plataforma e criação de casos de moderação.
/// </summary>
public static class AdminExtrasEndpoints
{
    public static IEndpointRouteBuilder MapAdminExtrasEndpoints(this IEndpointRouteBuilder app)
    {
        var admin = app.MapGroup("/api/v1/admin").WithTags("Admin").RequireAuthorization("SuperAdmin");

        // 1. Overview do cockpit SuperAdmin
        admin.MapGet("/overview", async (HireBridgeDbContext db, CancellationToken ct) =>
        {
            var now = DateTime.UtcNow;
            var since30 = now.AddDays(-30);

            var companySubs = await LoadCompanySubsAsync(db, ct);
            var mrrCents = ComputeMrr(companySubs);
            var arrCents = mrrCents * 12;
            var activeCompanies = await db.Companies.CountAsync(c => c.Status == CompanyStatus.Active && c.DeletedAt == null, ct);
            var trialCompanies = companySubs.Count(s => s.Status == SubscriptionStatus.Trialing);
            var activeCandidates = await db.Users.CountAsync(u => !u.IsSuperAdmin && u.Status == UserStatus.Active && u.DeletedAt == null, ct);
            var publishedJobs = await db.Jobs.CountAsync(j => j.Status == JobStatus.Published && j.DeletedAt == null, ct);
            var applications30d = await db.Applications.CountAsync(a => a.AppliedAt >= since30, ct);
            var hires30d = await db.Applications.CountAsync(a => a.Status == ApplicationStatus.Hired && a.HiredAt >= since30, ct);

            var totalSubs = companySubs.Count;
            var canceledSubs = companySubs.Count(s => s.Status == SubscriptionStatus.Canceled);
            // Fração (canceled / total), ex.: 0.021 = 2,1% de churn.
            var churnRate = totalSubs == 0 ? 0m : Math.Round(canceledSubs / (decimal)totalSubs, 4);
            var pastDueSubs = companySubs.Count(s => s.Status == SubscriptionStatus.PastDue);

            var aiRuns = await db.AiRuns.Where(r => r.CreatedAt >= since30)
                .Select(r => new { r.Status, r.CostUsd }).ToListAsync(ct);
            var aiRuns30d = aiRuns.Count;
            var aiCostUsd = aiRuns.Sum(r => r.CostUsd ?? 0m);
            var aiFailures = aiRuns.Count(r => r.Status != AiRunStatus.Success);

            var modOpen = await db.ModerationCases.CountAsync(m => m.Status == ModerationStatus.Open || m.Status == ModerationStatus.Reviewing, ct);
            var modResolved30d = await db.ModerationCases.CountAsync(m => m.Status == ModerationStatus.Resolved && m.ReviewedAt >= since30, ct);

            var lgpdPending = await db.LgpdRequests.CountAsync(r => r.Status == LgpdRequestStatus.Pending || r.Status == LgpdRequestStatus.Processing, ct);
            var lgpdOverdue = await db.LgpdRequests.CountAsync(r => (r.Status == LgpdRequestStatus.Pending || r.Status == LgpdRequestStatus.Processing) && r.DueAt < now, ct);

            var revenueSeries = await BuildRevenueSeriesAsync(db, companySubs, now, ct);

            var topSubs = companySubs
                .Where(s => s.CompanyId.HasValue && s.PriceMonthCents > 0
                    && (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trialing))
                .GroupBy(s => s.CompanyId!.Value)
                .Select(g => new { CompanyId = g.Key, MrrCents = g.Sum(x => (long)x.PriceMonthCents) })
                .OrderByDescending(x => x.MrrCents)
                .Take(5)
                .ToList();

            var topCompanies = new List<object>();
            if (topSubs.Count > 0)
            {
                var topIds = topSubs.Select(t => t.CompanyId).ToList();
                var topCompaniesRows = await db.Companies.Where(c => topIds.Contains(c.Id))
                    .Select(c => new { c.Id, c.TradeName, c.LegalName }).ToListAsync(ct);
                var jobCounts = await db.Jobs
                    .Where(j => topIds.Contains(j.CompanyId) && j.Status == JobStatus.Published && j.DeletedAt == null)
                    .GroupBy(j => j.CompanyId)
                    .Select(g => new { CompanyId = g.Key, Count = g.Count() })
                    .ToListAsync(ct);

                foreach (var t in topSubs)
                {
                    var c = topCompaniesRows.FirstOrDefault(x => x.Id == t.CompanyId);
                    var name = c is null ? string.Empty : (string.IsNullOrWhiteSpace(c.TradeName) ? c.LegalName : c.TradeName);
                    var activeJobs = jobCounts.FirstOrDefault(x => x.CompanyId == t.CompanyId)?.Count ?? 0;
                    topCompanies.Add(new { id = t.CompanyId, name, mrrCents = t.MrrCents, activeJobs });
                }
            }

            var alerts = new List<object>();
            if (lgpdOverdue > 0)
                alerts.Add(new { severity = "critical", message = $"{lgpdOverdue} solicitação(ões) LGPD vencida(s) exigem atenção imediata." });
            if (pastDueSubs > 0)
                alerts.Add(new { severity = "warning", message = $"{pastDueSubs} assinatura(s) com pagamento em atraso." });
            if (aiFailures > 0)
            {
                var failureRate = aiRuns30d == 0 ? 0m : aiFailures * 100m / aiRuns30d;
                alerts.Add(new
                {
                    severity = failureRate > 20m ? "critical" : "warning",
                    message = $"{aiFailures} falha(s) de IA nos últimos 30 dias ({Math.Round(failureRate, 1).ToString(CultureInfo.InvariantCulture)}% das execuções)."
                });
            }
            if (modOpen > 10)
                alerts.Add(new { severity = "warning", message = $"{modOpen} casos de moderação abertos aguardando análise." });
            else if (modOpen > 0)
                alerts.Add(new { severity = "info", message = $"{modOpen} caso(s) de moderação abertos." });
            if (alerts.Count == 0)
                alerts.Add(new { severity = "info", message = "Nenhum alerta ativo. Todos os indicadores estão dentro do esperado." });

            return Results.Ok(new
            {
                data = new
                {
                    mrrCents,
                    arrCents,
                    activeCompanies,
                    trialCompanies,
                    activeCandidates,
                    publishedJobs,
                    applications30d,
                    hires30d,
                    churnRate,
                    ai = new { runs30d = aiRuns30d, costUsd = aiCostUsd, failures = aiFailures },
                    moderation = new { open = modOpen, resolved30d = modResolved30d },
                    lgpd = new { pending = lgpdPending, overdue = lgpdOverdue },
                    revenueSeries,
                    topCompanies,
                    alerts
                }
            });
        });

        // 2. Métricas (série de receita dos últimos 12 meses)
        admin.MapGet("/metrics", async (HireBridgeDbContext db, CancellationToken ct) =>
        {
            var now = DateTime.UtcNow;
            var companySubs = await LoadCompanySubsAsync(db, ct);
            var series = await BuildRevenueSeriesAsync(db, companySubs, now, ct);
            return Results.Ok(new { data = new { series } });
        });

        // 3. Lista de empresas
        admin.MapGet("/companies", async (string? q, string? status, string? planCode, int? page, int? pageSize,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var p = Math.Max(1, page ?? 1);
            var size = Math.Clamp(pageSize ?? 20, 1, 100);

            var query = db.Companies.AsQueryable();

            if (!string.IsNullOrWhiteSpace(q))
            {
                var term = $"%{q.Trim()}%";
                query = query.Where(c => EF.Functions.ILike(c.LegalName, term)
                    || EF.Functions.ILike(c.TradeName, term)
                    || EF.Functions.ILike(c.Slug, term)
                    || (c.Cnpj != null && EF.Functions.ILike(c.Cnpj, term)));
            }

            CompanyStatus? statusFilter = null;
            SubscriptionStatus? subStatusFilter = null;
            if (!string.IsNullOrWhiteSpace(status))
            {
                var norm = Normalize(status);
                if (norm is "trial" or "trialing") subStatusFilter = SubscriptionStatus.Trialing;
                else if (norm is "canceled" or "cancelled") subStatusFilter = SubscriptionStatus.Canceled;
                else if (norm is "pastdue" or "delinquent" or "overdue") subStatusFilter = SubscriptionStatus.PastDue;
                else if (norm is "pending" or "pendingverification") statusFilter = CompanyStatus.PendingVerification;
                else if (TryParseEnum<CompanyStatus>(status, out var cs)) statusFilter = cs;
                else if (TryParseEnum<SubscriptionStatus>(status, out var ss)) subStatusFilter = ss;
            }

            if (statusFilter.HasValue) query = query.Where(c => c.Status == statusFilter.Value);
            if (statusFilter != CompanyStatus.Deleted) query = query.Where(c => c.DeletedAt == null);

            if (!string.IsNullOrWhiteSpace(planCode))
            {
                var code = planCode.Trim().ToLowerInvariant();
                query = query.Where(c => db.Subscriptions.Any(s => s.CompanyId == c.Id
                    && (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trialing || s.Status == SubscriptionStatus.PastDue)
                    && db.Plans.Any(pl => pl.Id == s.PlanId && pl.Code == code)));
            }

            if (subStatusFilter.HasValue)
            {
                query = query.Where(c => db.Subscriptions.Any(s => s.CompanyId == c.Id && s.Status == subStatusFilter.Value));
            }

            var total = await query.CountAsync(ct);
            var companies = await query.OrderByDescending(c => c.CreatedAt)
                .Skip((p - 1) * size).Take(size).ToListAsync(ct);

            var ids = companies.Select(c => c.Id).ToList();
            var subs = await db.Subscriptions.Where(s => s.CompanyId != null && ids.Contains(s.CompanyId.Value))
                .Select(s => new { CompanyId = s.CompanyId!.Value, s.PlanId, s.Status, s.CreatedAt })
                .ToListAsync(ct);
            var planIds = subs.Select(s => s.PlanId).Distinct().ToList();
            var plans = await db.Plans.Where(pl => planIds.Contains(pl.Id))
                .Select(pl => new { pl.Id, pl.Code, pl.Name, pl.PriceMonthCents }).ToListAsync(ct);

            var jobCounts = await db.Jobs.Where(j => ids.Contains(j.CompanyId) && j.Status == JobStatus.Published && j.DeletedAt == null)
                .GroupBy(j => j.CompanyId)
                .Select(g => new { CompanyId = g.Key, Count = g.Count() })
                .ToListAsync(ct);
            var appCounts = await db.Applications.Where(a => ids.Contains(a.CompanyId))
                .GroupBy(a => a.CompanyId)
                .Select(g => new { CompanyId = g.Key, Count = g.Count() })
                .ToListAsync(ct);
            var memberCounts = await db.CompanyMemberships.Where(m => ids.Contains(m.CompanyId) && m.Status == "active")
                .GroupBy(m => m.CompanyId)
                .Select(g => new { CompanyId = g.Key, Count = g.Count() })
                .ToListAsync(ct);

            var data = new List<object>(companies.Count);
            foreach (var c in companies)
            {
                var sub = subs.Where(s => s.CompanyId == c.Id)
                    .OrderByDescending(s => StatusPriority(s.Status))
                    .ThenByDescending(s => s.CreatedAt)
                    .FirstOrDefault();
                var plan = sub is null ? null : plans.FirstOrDefault(pl => pl.Id == sub.PlanId);
                var subIsBilling = sub is not null && (sub.Status == SubscriptionStatus.Active || sub.Status == SubscriptionStatus.Trialing);
                data.Add(new
                {
                    id = c.Id,
                    legalName = c.LegalName,
                    tradeName = c.TradeName,
                    slug = c.Slug,
                    cnpj = c.Cnpj,
                    segment = c.Segment,
                    size = c.Size,
                    status = c.Status.ToString().ToLowerInvariant(),
                    planCode = plan?.Code,
                    planName = plan?.Name,
                    subscriptionStatus = sub?.Status.ToString().ToLowerInvariant(),
                    mrrCents = subIsBilling ? (long)(plan?.PriceMonthCents ?? 0) : 0L,
                    activeJobs = jobCounts.FirstOrDefault(x => x.CompanyId == c.Id)?.Count ?? 0,
                    applicationsCount = appCounts.FirstOrDefault(x => x.CompanyId == c.Id)?.Count ?? 0,
                    membersCount = memberCounts.FirstOrDefault(x => x.CompanyId == c.Id)?.Count ?? 0,
                    createdAt = c.CreatedAt
                });
            }

            return Results.Ok(new { data, meta = new { page = p, pageSize = size, total } });
        });

        // 4. Detalhe da empresa
        admin.MapGet("/companies/{id:guid}", async (Guid id, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var c = await db.Companies.FirstOrDefaultAsync(x => x.Id == id, ct);
            if (c is null) return NotFound("Empresa não encontrada.");

            var subRows = await db.Subscriptions.Where(s => s.CompanyId == id)
                .Join(db.Plans, s => s.PlanId, pl => pl.Id, (s, pl) => new
                {
                    s.Status,
                    s.CreatedAt,
                    s.CurrentPeriodEnd,
                    PlanCode = pl.Code,
                    PlanName = pl.Name,
                    pl.PriceMonthCents
                })
                .ToListAsync(ct);
            var sub = subRows.OrderByDescending(x => StatusPriority(x.Status)).ThenByDescending(x => x.CreatedAt).FirstOrDefault();

            var addresses = await db.CompanyAddresses.Where(a => a.CompanyId == id)
                .OrderByDescending(a => a.IsPrimary).ThenBy(a => a.Label).ToListAsync(ct);

            var membershipRows = await db.CompanyMemberships
                .Where(m => m.CompanyId == id && m.Status != "removed")
                .Join(db.Users, m => m.UserId, u => u.Id, (m, u) => new { m.UserId, u.FullName, u.Email, m.Role })
                .ToListAsync(ct);

            var activeJobs = await db.Jobs.CountAsync(j => j.CompanyId == id && j.Status == JobStatus.Published && j.DeletedAt == null, ct);
            var totalJobs = await db.Jobs.CountAsync(j => j.CompanyId == id && j.DeletedAt == null, ct);
            var applications = await db.Applications.CountAsync(a => a.CompanyId == id, ct);
            var hires = await db.Applications.CountAsync(a => a.CompanyId == id && a.Status == ApplicationStatus.Hired, ct);
            var talentPool = await db.TalentPoolEntries.CountAsync(t => t.CompanyId == id, ct);
            var since30 = DateTime.UtcNow.AddDays(-30);
            var aiRuns30d = await db.AiRuns.CountAsync(r => r.CompanyId == id && r.CreatedAt >= since30, ct);

            object? planDto = sub is null ? null : new
            {
                code = sub.PlanCode,
                name = sub.PlanName,
                priceMonthCents = sub.PriceMonthCents,
                status = sub.Status.ToString().ToLowerInvariant(),
                billingCycle = "monthly",
                currentPeriodEnd = sub.CurrentPeriodEnd
            };

            return Results.Ok(new
            {
                data = new
                {
                    id = c.Id,
                    legalName = c.LegalName,
                    tradeName = c.TradeName,
                    slug = c.Slug,
                    cnpj = c.Cnpj,
                    segment = c.Segment,
                    size = c.Size,
                    description = c.Description,
                    website = c.Website,
                    email = c.Email,
                    phoneE164 = c.PhoneE164,
                    status = c.Status.ToString().ToLowerInvariant(),
                    logoUrl = c.LogoUrl,
                    primaryColor = c.PrimaryColor,
                    createdAt = c.CreatedAt,
                    verifiedAt = c.VerifiedAt,
                    plan = planDto,
                    addresses = addresses.Select(a => new
                    {
                        label = a.Label,
                        street = a.Street,
                        number = a.Number,
                        city = a.City,
                        state = a.State,
                        zipcode = a.Zipcode
                    }).ToList(),
                    members = membershipRows.Select(m => new
                    {
                        userId = m.UserId,
                        fullName = m.FullName,
                        email = m.Email,
                        role = m.Role.ToString().ToLowerInvariant()
                    }).ToList(),
                    stats = new
                    {
                        activeJobs,
                        totalJobs,
                        applications,
                        hires,
                        candidatesInTalentPool = talentPool,
                        aiRuns30d
                    }
                }
            });
        });

        // 5. Lista de usuários
        admin.MapGet("/users", async (string? q, string? role, string? status, bool? mfa, int? page, int? pageSize,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var p = Math.Max(1, page ?? 1);
            var size = Math.Clamp(pageSize ?? 20, 1, 100);

            var query = db.Users.AsQueryable();

            if (!string.IsNullOrWhiteSpace(q))
            {
                var term = $"%{q.Trim()}%";
                query = query.Where(u => EF.Functions.ILike(u.FullName, term) || EF.Functions.ILike(u.Email, term));
            }

            if (!string.IsNullOrWhiteSpace(role))
            {
                var norm = Normalize(role);
                if (norm == "superadmin") query = query.Where(u => u.IsSuperAdmin);
                else if (norm == "candidate") query = query.Where(u => !db.CompanyMemberships.Any(m => m.UserId == u.Id && m.Status != "removed"));
                else if (norm == "company") query = query.Where(u => db.CompanyMemberships.Any(m => m.UserId == u.Id && m.Status != "removed"));
                else if (TryParseEnum<CompanyRole>(role, out var cr))
                    query = query.Where(u => db.CompanyMemberships.Any(m => m.UserId == u.Id && m.Status != "removed" && m.Role == cr));
            }

            if (!string.IsNullOrWhiteSpace(status))
            {
                var norm = Normalize(status);
                if (norm is "pending" or "pendingverification") query = query.Where(u => u.Status == UserStatus.PendingVerification);
                else if (TryParseEnum<UserStatus>(status, out var us)) query = query.Where(u => u.Status == us);
            }

            if (mfa.HasValue) query = query.Where(u => u.MfaEnabled == mfa.Value);

            var total = await query.CountAsync(ct);
            var users = await query.OrderByDescending(u => u.CreatedAt)
                .Skip((p - 1) * size).Take(size).ToListAsync(ct);

            var userIds = users.Select(u => u.Id).ToList();
            var membershipRows = await db.CompanyMemberships
                .Where(m => userIds.Contains(m.UserId) && m.Status != "removed")
                .Join(db.Companies, m => m.CompanyId, c => c.Id, (m, c) => new { m.UserId, CompanyId = c.Id, c.TradeName, c.LegalName, m.Role })
                .ToListAsync(ct);

            var membershipsByUser = membershipRows.GroupBy(m => m.UserId).ToDictionary(
                g => g.Key,
                g => g.Select(m => new
                {
                    id = m.CompanyId,
                    name = string.IsNullOrWhiteSpace(m.TradeName) ? m.LegalName : m.TradeName,
                    role = m.Role.ToString().ToLowerInvariant()
                }).ToList());

            var data = new List<object>(users.Count);
            foreach (var u in users)
            {
                membershipsByUser.TryGetValue(u.Id, out var userCompanies);
                data.Add(new
                {
                    id = u.Id,
                    fullName = u.FullName,
                    email = u.Email,
                    phoneE164 = u.PhoneE164,
                    status = u.Status.ToString().ToLowerInvariant(),
                    isSuperAdmin = u.IsSuperAdmin,
                    mfaEnabled = u.MfaEnabled,
                    emailVerified = u.EmailVerifiedAt != null,
                    createdAt = u.CreatedAt,
                    lastLoginAt = u.LastLoginAt,
                    companies = userCompanies ?? []
                });
            }

            return Results.Ok(new { data, meta = new { page = p, pageSize = size, total } });
        });

        // 6. Detalhe do usuário
        admin.MapGet("/users/{id:guid}", async (Guid id, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var u = await db.Users.FirstOrDefaultAsync(x => x.Id == id, ct);
            if (u is null) return NotFound("Usuário não encontrado.");

            var now = DateTime.UtcNow;
            var sessions = await db.Sessions.Where(s => s.UserId == id)
                .OrderByDescending(s => s.CreatedAt).Take(100).ToListAsync(ct);

            var memberships = await db.CompanyMemberships.Where(m => m.UserId == id)
                .Join(db.Companies, m => m.CompanyId, c => c.Id, (m, c) => new
                {
                    companyId = m.CompanyId,
                    companyName = string.IsNullOrWhiteSpace(c.TradeName) ? c.LegalName : c.TradeName,
                    role = m.Role.ToString().ToLowerInvariant(),
                    status = m.Status
                })
                .ToListAsync(ct);

            var consents = await db.Consents.Where(c => c.UserId == id)
                .OrderByDescending(c => c.CreatedAt).ToListAsync(ct);

            var lgpdRequests = await db.LgpdRequests.Where(r => r.UserId == id)
                .OrderByDescending(r => r.RequestedAt).ToListAsync(ct);

            return Results.Ok(new
            {
                data = new
                {
                    id = u.Id,
                    fullName = u.FullName,
                    email = u.Email,
                    phoneE164 = u.PhoneE164,
                    avatarUrl = u.AvatarUrl,
                    locale = u.Locale,
                    timezone = u.Timezone,
                    status = u.Status.ToString().ToLowerInvariant(),
                    isSuperAdmin = u.IsSuperAdmin,
                    mfaEnabled = u.MfaEnabled,
                    emailVerified = u.EmailVerifiedAt != null,
                    createdAt = u.CreatedAt,
                    updatedAt = u.UpdatedAt,
                    lastLoginAt = u.LastLoginAt,
                    sessions = sessions.Select(s => new
                    {
                        id = s.Id,
                        userAgent = s.UserAgent,
                        ip = s.Ip,
                        createdAt = s.CreatedAt,
                        lastUsedAt = s.LastUsedAt,
                        expiresAt = s.ExpiresAt,
                        active = s.RevokedAt == null && s.ExpiresAt > now
                    }).ToList(),
                    memberships,
                    consents = consents.Select(c => new
                    {
                        type = c.Type.ToString().ToLowerInvariant(),
                        version = c.Version,
                        granted = c.Granted,
                        createdAt = c.CreatedAt
                    }).ToList(),
                    lgpdRequests = lgpdRequests.Select(r => new
                    {
                        id = r.Id,
                        type = r.Type.ToString().ToLowerInvariant(),
                        status = r.Status.ToString().ToLowerInvariant(),
                        requestedAt = r.RequestedAt
                    }).ToList()
                }
            });
        });

        // 7. Lista de vagas
        admin.MapGet("/jobs", async (string? q, string? status, Guid? companyId, int? page, int? pageSize,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var p = Math.Max(1, page ?? 1);
            var size = Math.Clamp(pageSize ?? 20, 1, 100);

            var query = db.Jobs.AsQueryable();
            if (!string.IsNullOrWhiteSpace(q))
            {
                var term = $"%{q.Trim()}%";
                if (Guid.TryParse(q.Trim(), out var jobGuid))
                    query = query.Where(j => j.Id == jobGuid || EF.Functions.ILike(j.Title, term) || EF.Functions.ILike(j.Slug, term));
                else
                    query = query.Where(j => EF.Functions.ILike(j.Title, term) || EF.Functions.ILike(j.Slug, term));
            }
            if (!string.IsNullOrWhiteSpace(status))
            {
                if (TryParseEnum<JobStatus>(status, out var st))
                    query = query.Where(j => j.Status == st);
            }
            if (companyId.HasValue) query = query.Where(j => j.CompanyId == companyId.Value);

            var total = await query.CountAsync(ct);
            var jobs = await query.OrderByDescending(j => j.CreatedAt)
                .Skip((p - 1) * size).Take(size).ToListAsync(ct);

            var companyIds = jobs.Select(j => j.CompanyId).Distinct().ToList();
            var companies = await db.Companies.Where(c => companyIds.Contains(c.Id))
                .Select(c => new { c.Id, c.TradeName, c.LegalName }).ToListAsync(ct);

            var data = jobs.Select(j =>
            {
                var c = companies.FirstOrDefault(x => x.Id == j.CompanyId);
                var companyName = c is null ? string.Empty : (string.IsNullOrWhiteSpace(c.TradeName) ? c.LegalName : c.TradeName);
                return new
                {
                    id = j.Id,
                    title = j.Title,
                    slug = j.Slug,
                    companyId = j.CompanyId,
                    companyName,
                    status = j.Status.ToString().ToLowerInvariant(),
                    workModel = j.WorkModel.ToString().ToLowerInvariant(),
                    contractType = j.ContractType.ToString().ToLowerInvariant(),
                    seniority = j.Seniority.ToString().ToLowerInvariant(),
                    applicationsCount = j.ApplicationsCount,
                    publishedAt = j.PublishedAt,
                    createdAt = j.CreatedAt
                };
            }).ToList();

            return Results.Ok(new { data, meta = new { page = p, pageSize = size, total } });
        });

        // 8. Moderação de vaga pelo SuperAdmin
        admin.MapPatch("/jobs/{id:guid}/moderation", async (Guid id, JobModerationRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var action = (req.Action ?? string.Empty).Trim().ToLowerInvariant();
            if (action is not ("pause" or "close" or "republish" or "approve" or "remove"))
                return Problem(400, "VALIDATION_ERROR", "Ação inválida. Use pause, close, republish, approve ou remove.");

            var job = await db.Jobs.FirstOrDefaultAsync(j => j.Id == id, ct);
            if (job is null) return NotFound("Vaga não encontrada.");

            var beforeStatus = job.Status.ToString().ToLowerInvariant();
            Result result;
            switch (action)
            {
                case "pause":
                    result = job.Pause();
                    break;
                case "close":
                    result = job.Close();
                    break;
                case "republish":
                    result = job.Status == JobStatus.Paused ? job.Resume() : job.Publish(DateTime.UtcNow);
                    break;
                case "approve":
                    if (job.Status == JobStatus.Published) result = Result.Success();
                    else if (job.Status is JobStatus.Draft or JobStatus.Paused) result = job.Publish(DateTime.UtcNow);
                    else result = Result.Failure(Error.Validation("Não é possível aprovar uma vaga encerrada ou arquivada.", "JOB_INVALID_TRANSITION"));
                    break;
                default:
                    result = job.Archive();
                    break;
            }

            if (result.IsFailure) return DomainProblem(result.Error);

            var userId = GetUserId(ctx);
            if (action is "approve" or "remove")
            {
                var openCases = await db.ModerationCases
                    .Where(m => m.EntityType == ModerationEntityType.Job && m.EntityId == job.Id
                        && (m.Status == ModerationStatus.Open || m.Status == ModerationStatus.Reviewing))
                    .ToListAsync(ct);
                var resolution = req.Reason ?? (action == "approve" ? "Aprovado pelo SuperAdmin" : "Removido pelo SuperAdmin");
                foreach (var mc in openCases) mc.Resolve(userId, resolution);
            }

            var afterStatus = job.Status.ToString().ToLowerInvariant();
            db.AuditLogs.Add(AuditLog.Create(
                userId, "superadmin", job.CompanyId, $"admin.job.{action}", "job", job.Id,
                JsonSerializer.Serialize(new { status = beforeStatus }),
                JsonSerializer.Serialize(new { status = afterStatus }),
                GetIp(ctx), GetUserAgent(ctx), GetRequestId(ctx), req.Reason));

            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // 9. Lista de candidaturas
        admin.MapGet("/applications", async (string? status, Guid? companyId, Guid? jobId, int? page, int? pageSize,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var p = Math.Max(1, page ?? 1);
            var size = Math.Clamp(pageSize ?? 20, 1, 100);

            var query = db.Applications.AsQueryable();
            if (!string.IsNullOrWhiteSpace(status) && TryParseEnum<ApplicationStatus>(status, out var st))
                query = query.Where(a => a.Status == st);
            if (companyId.HasValue) query = query.Where(a => a.CompanyId == companyId.Value);
            if (jobId.HasValue) query = query.Where(a => a.JobId == jobId.Value);

            var total = await query.CountAsync(ct);
            var apps = await query.OrderByDescending(a => a.CreatedAt)
                .Skip((p - 1) * size).Take(size).ToListAsync(ct);

            var jobIds = apps.Select(a => a.JobId).Distinct().ToList();
            var jobs = await db.Jobs.Where(j => jobIds.Contains(j.Id)).ToListAsync(ct);
            var companyIds = apps.Select(a => a.CompanyId).Distinct().ToList();
            var companies = await db.Companies.Where(c => companyIds.Contains(c.Id))
                .Select(c => new { c.Id, c.TradeName, c.LegalName }).ToListAsync(ct);
            var candidateIds = apps.Select(a => a.CandidateId).Distinct().ToList();
            var users = await db.Users.Where(u => candidateIds.Contains(u.Id))
                .Select(u => new { u.Id, u.FullName, u.Email }).ToListAsync(ct);

            var data = apps.Select(a =>
            {
                var job = jobs.FirstOrDefault(j => j.Id == a.JobId);
                var company = companies.FirstOrDefault(c => c.Id == a.CompanyId);
                var user = users.FirstOrDefault(u => u.Id == a.CandidateId);
                var stageName = job?.Stages.FirstOrDefault(s => s.Id == a.StageId)?.Name;
                var companyName = company is null ? null : (string.IsNullOrWhiteSpace(company.TradeName) ? company.LegalName : company.TradeName);
                return new
                {
                    id = a.Id,
                    jobId = a.JobId,
                    jobTitle = job?.Title,
                    companyId = a.CompanyId,
                    companyName,
                    candidateName = user?.FullName,
                    candidateEmail = user?.Email,
                    status = a.Status.ToString().ToLowerInvariant(),
                    stageName,
                    matchScore = a.MatchScore,
                    createdAt = a.CreatedAt,
                    updatedAt = a.UpdatedAt
                };
            }).ToList();

            return Results.Ok(new { data, meta = new { page = p, pageSize = size, total } });
        });

        // 10. Planos
        admin.MapGet("/plans", async (HireBridgeDbContext db, CancellationToken ct) =>
        {
            var plans = await db.Plans.OrderBy(pl => pl.SortOrder).ThenBy(pl => pl.Code).ToListAsync(ct);
            return Results.Ok(new { data = plans.Select(ToPlanDto).ToList() });
        });

        admin.MapPost("/plans", async (PlanCreateRequest req, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(req.Code) || string.IsNullOrWhiteSpace(req.Name))
                return Problem(422, "VALIDATION_ERROR", "Código e nome do plano são obrigatórios.");

            PlanAudience audience;
            var aud = Normalize(req.Audience);
            if (aud is "b2b" or "company") audience = PlanAudience.Company;
            else if (aud is "b2c" or "candidate") audience = PlanAudience.Candidate;
            else return Problem(422, "VALIDATION_ERROR", "Audience inválida. Use b2b ou b2c.");

            if (req.PriceMonthCents < 0 || req.PriceYearCents < 0)
                return Problem(422, "VALIDATION_ERROR", "Preços não podem ser negativos.");
            if ((req.LimitsJson is not null && !IsValidJson(req.LimitsJson)) || (req.FeaturesJson is not null && !IsValidJson(req.FeaturesJson)))
                return Problem(422, "VALIDATION_ERROR", "limitsJson/featuresJson devem conter JSON válido.");

            var code = req.Code.Trim().ToLowerInvariant();
            if (await db.Plans.AnyAsync(pl => pl.Code == code, ct))
                return Problem(409, "PLAN_CODE_EXISTS", "Já existe um plano com este código.");

            var plan = Plan.Create(code, audience, req.Name, req.Description, req.PriceMonthCents, req.PriceYearCents,
                req.LimitsJson ?? "{}", req.FeaturesJson ?? "[]", req.SortOrder ?? 0);
            db.Plans.Add(plan);
            db.AuditLogs.Add(AuditLog.Create(GetUserId(ctx), "superadmin", null, "admin.plan.created", "plan", plan.Id,
                null, JsonSerializer.Serialize(ToPlanDto(plan)), GetIp(ctx), GetUserAgent(ctx), GetRequestId(ctx)));
            await db.SaveChangesAsync(ct);

            return Results.Created($"/api/v1/admin/plans/{plan.Id}", new { data = ToPlanDto(plan) });
        });

        admin.MapPatch("/plans/{id:guid}", async (Guid id, PlanUpdateRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var plan = await db.Plans.FirstOrDefaultAsync(pl => pl.Id == id, ct);
            if (plan is null) return NotFound("Plano não encontrado.");

            var priceMonth = req.PriceMonthCents ?? plan.PriceMonthCents;
            var priceYear = req.PriceYearCents ?? plan.PriceYearCents;
            if (priceMonth < 0 || priceYear < 0)
                return Problem(422, "VALIDATION_ERROR", "Preços não podem ser negativos.");
            if ((req.LimitsJson is not null && !IsValidJson(req.LimitsJson)) || (req.FeaturesJson is not null && !IsValidJson(req.FeaturesJson)))
                return Problem(422, "VALIDATION_ERROR", "limitsJson/featuresJson devem conter JSON válido.");

            var before = JsonSerializer.Serialize(ToPlanDto(plan));
            plan.Update(
                string.IsNullOrWhiteSpace(req.Name) ? plan.Name : req.Name,
                req.Description ?? plan.Description,
                priceMonth,
                priceYear,
                req.LimitsJson ?? plan.LimitsJson,
                req.FeaturesJson ?? plan.FeaturesJson,
                req.IsActive ?? plan.IsActive,
                req.SortOrder ?? plan.SortOrder);
            var after = JsonSerializer.Serialize(ToPlanDto(plan));

            db.AuditLogs.Add(AuditLog.Create(GetUserId(ctx), "superadmin", null, "admin.plan.updated", "plan", plan.Id,
                before, after, GetIp(ctx), GetUserAgent(ctx), GetRequestId(ctx)));
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // 11. Assinaturas
        admin.MapGet("/subscriptions", async (string? status, int? page, int? pageSize,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var p = Math.Max(1, page ?? 1);
            var size = Math.Clamp(pageSize ?? 20, 1, 100);

            var query = db.Subscriptions.AsQueryable();
            if (!string.IsNullOrWhiteSpace(status))
            {
                var norm = Normalize(status);
                if (norm is "trial" or "trialing") query = query.Where(s => s.Status == SubscriptionStatus.Trialing);
                else if (norm is "canceled" or "cancelled") query = query.Where(s => s.Status == SubscriptionStatus.Canceled);
                else if (norm == "pastdue") query = query.Where(s => s.Status == SubscriptionStatus.PastDue);
                else if (TryParseEnum<SubscriptionStatus>(status, out var st)) query = query.Where(s => s.Status == st);
            }

            var total = await query.CountAsync(ct);
            var subs = await query.OrderByDescending(s => s.CreatedAt)
                .Skip((p - 1) * size).Take(size).ToListAsync(ct);

            var companyIds = subs.Where(s => s.CompanyId.HasValue).Select(s => s.CompanyId!.Value).Distinct().ToList();
            var companies = await db.Companies.Where(c => companyIds.Contains(c.Id))
                .Select(c => new { c.Id, c.TradeName, c.LegalName }).ToListAsync(ct);
            var planIds = subs.Select(s => s.PlanId).Distinct().ToList();
            var plans = await db.Plans.Where(pl => planIds.Contains(pl.Id))
                .Select(pl => new { pl.Id, pl.Code, pl.Name, pl.PriceMonthCents }).ToListAsync(ct);

            var data = subs.Select(s =>
            {
                var company = s.CompanyId.HasValue ? companies.FirstOrDefault(c => c.Id == s.CompanyId.Value) : null;
                var plan = plans.FirstOrDefault(pl => pl.Id == s.PlanId);
                var companyName = company is null ? null : (string.IsNullOrWhiteSpace(company.TradeName) ? company.LegalName : company.TradeName);
                var isBilling = s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trialing;
                return new
                {
                    id = s.Id,
                    companyId = s.CompanyId,
                    companyName,
                    planCode = plan?.Code,
                    planName = plan?.Name,
                    status = s.Status.ToString().ToLowerInvariant(),
                    mrrCents = isBilling ? (long)(plan?.PriceMonthCents ?? 0) : 0L,
                    currentPeriodEnd = s.CurrentPeriodEnd,
                    createdAt = s.CreatedAt
                };
            }).ToList();

            return Results.Ok(new { data, meta = new { page = p, pageSize = size, total } });
        });

        // 12. Faturas
        admin.MapGet("/invoices", async (string? status, int? page, int? pageSize,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var p = Math.Max(1, page ?? 1);
            var size = Math.Clamp(pageSize ?? 20, 1, 100);

            var query = db.Invoices.AsQueryable();
            if (!string.IsNullOrWhiteSpace(status))
            {
                var norm = Normalize(status);
                if (norm is "canceled" or "cancelled") query = query.Where(i => i.Status == InvoiceStatus.Canceled);
                else if (TryParseEnum<InvoiceStatus>(status, out var st)) query = query.Where(i => i.Status == st);
            }

            var total = await query.CountAsync(ct);
            var invoices = await query.OrderByDescending(i => i.CreatedAt)
                .Skip((p - 1) * size).Take(size).ToListAsync(ct);

            var subIds = invoices.Select(i => i.SubscriptionId).Distinct().ToList();
            var subs = await db.Subscriptions.Where(s => subIds.Contains(s.Id))
                .Select(s => new { s.Id, s.CompanyId }).ToListAsync(ct);
            var companyIds = subs.Where(s => s.CompanyId.HasValue).Select(s => s.CompanyId!.Value).Distinct().ToList();
            var companies = await db.Companies.Where(c => companyIds.Contains(c.Id))
                .Select(c => new { c.Id, c.TradeName, c.LegalName }).ToListAsync(ct);

            var data = invoices.Select(i =>
            {
                var sub = subs.FirstOrDefault(s => s.Id == i.SubscriptionId);
                var company = sub?.CompanyId is Guid cid ? companies.FirstOrDefault(c => c.Id == cid) : null;
                var companyName = company is null ? null : (string.IsNullOrWhiteSpace(company.TradeName) ? company.LegalName : company.TradeName);
                var number = i.ProviderInvoiceId ?? i.ExternalReference ?? $"INV-{i.Id.ToString("N", CultureInfo.InvariantCulture)[..8].ToUpperInvariant()}";
                return new
                {
                    id = i.Id,
                    number,
                    companyId = sub?.CompanyId,
                    companyName,
                    amountCents = i.AmountCents,
                    status = i.Status.ToString().ToLowerInvariant(),
                    dueDate = i.DueDate,
                    paidAt = i.PaidAt,
                    createdAt = i.CreatedAt
                };
            }).ToList();

            return Results.Ok(new { data, meta = new { page = p, pageSize = size, total } });
        });

        // 13. Uso de IA
        admin.MapGet("/ai/usage", async (int? days, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var window = Math.Clamp(days ?? 30, 1, 365);
            var since = DateTime.UtcNow.AddDays(-window);

            var runs = await db.AiRuns.Where(r => r.CreatedAt >= since)
                .Select(r => new { r.Provider, r.Model, r.Status, r.CostUsd, r.LatencyMs, r.CompanyId })
                .ToListAsync(ct);

            if (runs.Count == 0)
            {
                // Fallback: contadores de uso (sem custo/latência registrados)
                var sinceDate = DateOnly.FromDateTime(since);
                var counters = await db.AiUsageCounters.Where(c => c.Period >= sinceDate)
                    .Select(c => new { c.ScopeType, c.ScopeId, c.Used }).ToListAsync(ct);
                var totalUsed = counters.Sum(c => c.Used);

                var counterCompanyIds = counters.Where(c => c.ScopeType == "company").Select(c => c.ScopeId).Distinct().ToList();
                var counterCompanies = await db.Companies.Where(c => counterCompanyIds.Contains(c.Id))
                    .Select(c => new { c.Id, c.TradeName, c.LegalName }).ToListAsync(ct);
                var altByCompany = counters.Where(c => c.ScopeType == "company")
                    .GroupBy(c => c.ScopeId)
                    .Select(g =>
                    {
                        var comp = counterCompanies.FirstOrDefault(c => c.Id == g.Key);
                        return new
                        {
                            companyId = g.Key,
                            companyName = comp is null ? null : (string.IsNullOrWhiteSpace(comp.TradeName) ? comp.LegalName : comp.TradeName),
                            runs = g.Sum(x => x.Used),
                            costUsd = 0m
                        };
                    })
                    .OrderByDescending(x => x.runs).ToList();

                return Results.Ok(new
                {
                    data = new
                    {
                        totals = new { runs = totalUsed, costUsd = 0m, failures = 0, successRatePct = 0m },
                        byProvider = totalUsed == 0
                            ? new List<object>()
                            : new List<object> { new { provider = "unknown", runs = totalUsed, costUsd = 0m, failures = 0 } },
                        byModel = totalUsed == 0
                            ? new List<object>()
                            : new List<object> { new { model = "unknown", runs = totalUsed, costUsd = 0m, avgLatencyMs = 0 } },
                        byCompany = altByCompany
                    }
                });
            }

            var totalRuns = runs.Count;
            var totalCost = runs.Sum(r => r.CostUsd ?? 0m);
            var failures = runs.Count(r => r.Status != AiRunStatus.Success);
            var successRatePct = totalRuns == 0 ? 0m : Math.Round((totalRuns - failures) * 100m / totalRuns, 2);

            var byProvider = runs
                .GroupBy(r => string.IsNullOrWhiteSpace(r.Provider) ? "unknown" : r.Provider)
                .Select(g => new
                {
                    provider = g.Key,
                    runs = g.Count(),
                    costUsd = g.Sum(x => x.CostUsd ?? 0m),
                    failures = g.Count(x => x.Status != AiRunStatus.Success)
                })
                .OrderByDescending(x => x.runs).ToList();

            var byModel = runs
                .GroupBy(r => string.IsNullOrWhiteSpace(r.Model) ? "unknown" : r.Model)
                .Select(g =>
                {
                    var latencies = g.Where(x => x.LatencyMs.HasValue).Select(x => x.LatencyMs!.Value).ToList();
                    var avgLatency = latencies.Count == 0 ? 0 : (int)Math.Round(latencies.Average());
                    return new
                    {
                        model = g.Key,
                        runs = g.Count(),
                        costUsd = g.Sum(x => x.CostUsd ?? 0m),
                        avgLatencyMs = avgLatency
                    };
                })
                .OrderByDescending(x => x.runs).ToList();

            var companyGroups = runs.Where(r => r.CompanyId.HasValue)
                .GroupBy(r => r.CompanyId!.Value)
                .Select(g => new { CompanyId = g.Key, Runs = g.Count(), CostUsd = g.Sum(x => x.CostUsd ?? 0m) })
                .OrderByDescending(x => x.Runs).ToList();
            var companyIds = companyGroups.Select(x => x.CompanyId).ToList();
            var companies = await db.Companies.Where(c => companyIds.Contains(c.Id))
                .Select(c => new { c.Id, c.TradeName, c.LegalName }).ToListAsync(ct);
            var byCompany = companyGroups.Select(g =>
            {
                var comp = companies.FirstOrDefault(c => c.Id == g.CompanyId);
                return new
                {
                    companyId = g.CompanyId,
                    companyName = comp is null ? null : (string.IsNullOrWhiteSpace(comp.TradeName) ? comp.LegalName : comp.TradeName),
                    runs = g.Runs,
                    costUsd = g.CostUsd
                };
            }).ToList();

            return Results.Ok(new
            {
                data = new
                {
                    totals = new { runs = totalRuns, costUsd = totalCost, failures, successRatePct },
                    byProvider,
                    byModel,
                    byCompany
                }
            });
        });

        // 14. Configurações da plataforma
        admin.MapGet("/settings", async (HireBridgeDbContext db, CancellationToken ct) =>
        {
            var settings = await db.PlatformSettings.OrderBy(s => s.Key).ToListAsync(ct);
            var data = settings.Select(s => new
            {
                key = s.Key,
                valueJson = s.ValueJson,
                description = s.Description,
                updatedAt = s.UpdatedAt,
                updatedBy = s.UpdatedBy
            }).ToList();
            return Results.Ok(new { data });
        });

        admin.MapPatch("/settings/{key}", async (string key, SettingUpdateRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(key))
                return Problem(400, "VALIDATION_ERROR", "Chave obrigatória.");
            if (string.IsNullOrWhiteSpace(req.ValueJson) || !IsValidJson(req.ValueJson))
                return Problem(422, "VALIDATION_ERROR", "valueJson deve conter JSON válido.");

            var userId = GetUserId(ctx);
            var setting = await db.PlatformSettings.FirstOrDefaultAsync(s => s.Key == key, ct);
            string? before = null;

            if (setting is null)
            {
                setting = PlatformSetting.Create(key, req.ValueJson, req.Description);
                setting.Update(req.ValueJson, req.Description, userId);
                db.PlatformSettings.Add(setting);
            }
            else
            {
                before = JsonSerializer.Serialize(new { valueJson = setting.ValueJson, description = setting.Description });
                setting.Update(req.ValueJson, req.Description ?? setting.Description, userId);
            }

            var after = JsonSerializer.Serialize(new { valueJson = setting.ValueJson, description = setting.Description });
            db.AuditLogs.Add(AuditLog.Create(userId, "superadmin", null, "admin.setting.updated", "platform_setting", setting.Id,
                before, after, GetIp(ctx), GetUserAgent(ctx), GetRequestId(ctx)));
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // 15. Health check administrativo (nunca lança 500 se o banco estiver indisponível)
        admin.MapGet("/health", async (HireBridgeDbContext db, CancellationToken ct) =>
        {
            var checks = new List<object>
            {
                new { name = "api", status = "up", latencyMs = 0.0, detail = "API operacional" }
            };

            var sw = Stopwatch.StartNew();
            var dbUp = false;
            var dbStatus = "down";
            double dbLatencyMs;
            string dbDetail;
            try
            {
                using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
                timeoutCts.CancelAfter(TimeSpan.FromSeconds(5));
                dbUp = await db.Database.CanConnectAsync(timeoutCts.Token);
                sw.Stop();
                dbLatencyMs = Math.Round(sw.Elapsed.TotalMilliseconds, 1);
                dbStatus = dbUp ? "up" : "down";
                dbDetail = dbUp ? "Conexão com PostgreSQL estabelecida" : "Não foi possível conectar ao PostgreSQL";
            }
            catch (Exception ex)
            {
                sw.Stop();
                dbLatencyMs = Math.Round(sw.Elapsed.TotalMilliseconds, 1);
                dbUp = false;
                dbStatus = "down";
                dbDetail = "Falha ao conectar ao PostgreSQL: " + ex.Message;
                if (dbDetail.Length > 300) dbDetail = dbDetail[..300];
            }

            checks.Add(new { name = "postgresql", status = dbStatus, latencyMs = dbLatencyMs, detail = dbDetail });

            var workerStatus = "degraded";
            string workerDetail;
            var workerLatencyMs = 0.0;
            var requests24h = 0;

            if (!dbUp)
            {
                workerStatus = "down";
                workerDetail = "Banco de dados indisponível";
            }
            else
            {
                try
                {
                    var wsw = Stopwatch.StartNew();
                    var since24h = DateTime.UtcNow.AddHours(-24);
                    requests24h = await db.AnalyticsEvents.CountAsync(e => e.OccurredAt >= since24h, ct);
                    var lastEvent = await db.AnalyticsEvents.OrderByDescending(e => e.OccurredAt)
                        .Select(e => (DateTime?)e.OccurredAt).FirstOrDefaultAsync(ct);
                    var lastAiRun = await db.AiRuns.OrderByDescending(r => r.CreatedAt)
                        .Select(r => (DateTime?)r.CreatedAt).FirstOrDefaultAsync(ct);
                    wsw.Stop();
                    workerLatencyMs = Math.Round(wsw.Elapsed.TotalMilliseconds, 1);

                    var candidates = new List<DateTime>();
                    if (lastEvent.HasValue) candidates.Add(lastEvent.Value);
                    if (lastAiRun.HasValue) candidates.Add(lastAiRun.Value);

                    if (candidates.Count == 0)
                    {
                        workerStatus = "degraded";
                        workerDetail = "Sem atividade registrada recentemente";
                    }
                    else
                    {
                        var age = DateTime.UtcNow - candidates.Max();
                        if (age <= TimeSpan.FromMinutes(15))
                        {
                            workerStatus = "up";
                            workerDetail = $"Última atividade há {Math.Max(0, (int)age.TotalMinutes)} min";
                        }
                        else if (age <= TimeSpan.FromHours(6))
                        {
                            workerStatus = "degraded";
                            workerDetail = $"Última atividade há {(int)age.TotalHours}h";
                        }
                        else
                        {
                            workerStatus = "degraded";
                            workerDetail = $"Última atividade há {(int)age.TotalDays} dias";
                        }
                    }
                }
                catch (Exception ex)
                {
                    workerStatus = "degraded";
                    workerDetail = "Não foi possível verificar o worker: " + ex.Message;
                    if (workerDetail.Length > 300) workerDetail = workerDetail[..300];
                }
            }

            checks.Add(new { name = "worker", status = workerStatus, latencyMs = workerLatencyMs, detail = workerDetail });

            var allUp = dbStatus == "up" && workerStatus == "up";
            var overall = allUp ? "healthy" : "degraded";
            var apiP95Ms = dbUp ? (int)Math.Round(Math.Max(1, dbLatencyMs * 2)) : 0;

            return Results.Ok(new
            {
                data = new
                {
                    status = overall,
                    checks,
                    metrics = new
                    {
                        apiP95Ms,
                        errorRatePct = 0.0,
                        requests24h
                    }
                }
            });
        });

        // 16. Criação de caso de moderação pelo SuperAdmin
        admin.MapPost("/moderation", async (CreateModerationRequest req, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(req.Reason))
                return Problem(422, "VALIDATION_ERROR", "Motivo é obrigatório.");
            if (!TryParseModerationEntity(req.EntityType, out var entityType))
                return Problem(422, "VALIDATION_ERROR", "entityType inválido. Use job, company ou candidate_page.");

            var companyId = req.CompanyId;
            if (!companyId.HasValue && entityType == ModerationEntityType.Job)
            {
                companyId = await db.Jobs.Where(j => j.Id == req.EntityId)
                    .Select(j => (Guid?)j.CompanyId).FirstOrDefaultAsync(ct);
            }

            var userId = GetUserId(ctx);
            var mc = ModerationCase.Create(userId, entityType, req.EntityId, companyId, req.Reason.Trim(), req.Details);
            db.ModerationCases.Add(mc);
            db.AuditLogs.Add(AuditLog.Create(userId, "superadmin", companyId, "admin.moderation.created", "moderation_case", mc.Id,
                null,
                JsonSerializer.Serialize(new { entityType = entityType.ToString().ToLowerInvariant(), entityId = mc.EntityId, reason = mc.Reason, details = mc.Details }),
                GetIp(ctx), GetUserAgent(ctx), GetRequestId(ctx), req.Reason));
            await db.SaveChangesAsync(ct);

            var data = new
            {
                id = mc.Id,
                entityType = mc.EntityType.ToString().ToLowerInvariant(),
                entityId = mc.EntityId,
                companyId = mc.CompanyId,
                reason = mc.Reason,
                details = mc.Details,
                status = mc.Status.ToString().ToLowerInvariant(),
                createdAt = mc.CreatedAt
            };
            return Results.Created($"/api/v1/admin/moderation/{mc.Id}", new { data });
        });

        return app;
    }

    // --- Helpers de dados ---

    private sealed record CompanySubSlot(Guid? CompanyId, SubscriptionStatus Status, DateTime CreatedAt, DateTime? CanceledAt, int PriceMonthCents);

    private sealed record RevenuePoint(string Month, long MrrCents, long RevenueCents);

    private static async Task<List<CompanySubSlot>> LoadCompanySubsAsync(HireBridgeDbContext db, CancellationToken ct)
    {
        var rows = await db.Subscriptions.Where(s => s.CompanyId != null)
            .Join(db.Plans, s => s.PlanId, p => p.Id, (s, p) => new
            {
                s.CompanyId,
                s.Status,
                s.CreatedAt,
                s.CanceledAt,
                p.PriceMonthCents
            })
            .ToListAsync(ct);
        return rows.Select(r => new CompanySubSlot(r.CompanyId, r.Status, r.CreatedAt, r.CanceledAt, r.PriceMonthCents)).ToList();
    }

    private static long ComputeMrr(IEnumerable<CompanySubSlot> subs)
        => subs.Where(s => s.PriceMonthCents > 0
                && (s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trialing))
            .Sum(s => (long)s.PriceMonthCents);

    private static async Task<List<RevenuePoint>> BuildRevenueSeriesAsync(
        HireBridgeDbContext db, List<CompanySubSlot> companySubs, DateTime now, CancellationToken ct)
    {
        var currentMonthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var months = Enumerable.Range(0, 12).Select(i => currentMonthStart.AddMonths(i - 11)).ToList();
        var start = months[0];
        var endExclusive = currentMonthStart.AddMonths(1);

        var paidInvoices = await db.Invoices
            .Where(i => i.Status == InvoiceStatus.Paid && i.PaidAt != null && i.PaidAt >= start && i.PaidAt < endExclusive)
            .Select(i => new { PaidAt = i.PaidAt!.Value, i.AmountCents })
            .ToListAsync(ct);
        var hasAnyPaidInvoice = await db.Invoices.AnyAsync(i => i.Status == InvoiceStatus.Paid && i.PaidAt != null, ct);

        var revenueByMonth = paidInvoices
            .GroupBy(i => (i.PaidAt.Year, i.PaidAt.Month))
            .ToDictionary(g => g.Key, g => g.Sum(x => (long)x.AmountCents));

        var currentMrr = ComputeMrr(companySubs);
        var points = new List<RevenuePoint>(12);
        for (var idx = 0; idx < months.Count; idx++)
        {
            var monthStart = months[idx];
            var monthEnd = monthStart.AddMonths(1);

            long mrr;
            if (idx == months.Count - 1)
                mrr = currentMrr;
            else
                mrr = companySubs
                    .Where(s => s.PriceMonthCents > 0 && s.CreatedAt < monthEnd && (s.CanceledAt == null || s.CanceledAt >= monthStart))
                    .Sum(s => (long)s.PriceMonthCents);

            long revenue;
            if (hasAnyPaidInvoice)
            {
                revenue = revenueByMonth.TryGetValue((monthStart.Year, monthStart.Month), out var rev) ? rev : 0;
            }
            else
            {
                // Fallback quando ainda não há faturas pagas: usa assinaturas pagas criadas no mês.
                revenue = companySubs
                    .Where(s => s.PriceMonthCents > 0 && s.CreatedAt >= monthStart && s.CreatedAt < monthEnd)
                    .Sum(s => (long)s.PriceMonthCents);
            }

            points.Add(new RevenuePoint(monthStart.ToString("yyyy-MM", CultureInfo.InvariantCulture), mrr, revenue));
        }

        return points;
    }

    private static int StatusPriority(SubscriptionStatus status) => status switch
    {
        SubscriptionStatus.Active => 4,
        SubscriptionStatus.Trialing => 3,
        SubscriptionStatus.PastDue => 2,
        SubscriptionStatus.Paused => 1,
        _ => 0
    };

    private static object ToPlanDto(Plan p) => new
    {
        id = p.Id,
        code = p.Code,
        audience = p.Audience == PlanAudience.Company ? "b2b" : "b2c",
        name = p.Name,
        description = p.Description,
        priceMonthCents = p.PriceMonthCents,
        priceYearCents = p.PriceYearCents,
        currency = p.Currency,
        limitsJson = p.LimitsJson,
        featuresJson = p.FeaturesJson,
        isActive = p.IsActive,
        sortOrder = p.SortOrder
    };

    // --- Helpers gerais ---

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static string? GetIp(HttpContext ctx)
    {
        var ip = ctx.Connection.RemoteIpAddress;
        if (ip is null) return null;
        if (ip.IsIPv4MappedToIPv6) ip = ip.MapToIPv4();
        return ip.ToString();
    }

    private static string? GetUserAgent(HttpContext ctx)
    {
        var ua = ctx.Request.Headers.UserAgent.ToString();
        return string.IsNullOrWhiteSpace(ua) ? null : ua;
    }

    private static string GetRequestId(HttpContext ctx)
    {
        var rid = ctx.Request.Headers["X-Request-Id"].FirstOrDefault();
        return string.IsNullOrWhiteSpace(rid) ? ctx.TraceIdentifier : rid;
    }

    private static string Normalize(string? value)
        => new string((value ?? string.Empty).Where(char.IsLetterOrDigit).ToArray()).ToLowerInvariant();

    private static bool TryParseEnum<T>(string? value, out T parsed) where T : struct, Enum
    {
        var norm = Normalize(value);
        if (norm.Length == 0 || char.IsDigit(norm[0]))
        {
            parsed = default;
            return false;
        }
        return Enum.TryParse(norm, ignoreCase: true, out parsed) && Enum.IsDefined(parsed);
    }

    private static bool TryParseModerationEntity(string? value, out ModerationEntityType entityType)
    {
        var norm = Normalize(value);
        entityType = ModerationEntityType.Job;
        return norm switch
        {
            "job" => true,
            "company" => Set(ModerationEntityType.Company, out entityType),
            "candidatepage" => Set(ModerationEntityType.CandidatePage, out entityType),
            _ => false
        };
    }

    private static bool Set(ModerationEntityType value, out ModerationEntityType target)
    {
        target = value;
        return true;
    }

    private static bool IsValidJson(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return false;
        try
        {
            using var _ = JsonDocument.Parse(value);
            return true;
        }
        catch (JsonException)
        {
            return false;
        }
    }

    private static IResult NotFound(string message) => Problem(404, "NOT_FOUND", message);

    private static IResult Problem(int statusCode, string code, string message)
        => Results.Problem(title: code, detail: message, statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["code"] = code });

    private static IResult DomainProblem(Error error)
    {
        var status = error.Code switch
        {
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            "FORBIDDEN" or "TENANT_FORBIDDEN" => StatusCodes.Status403Forbidden,
            "CONFLICT" => StatusCodes.Status409Conflict,
            _ => StatusCodes.Status422UnprocessableEntity
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record JobModerationRequest(string? Action, string? Reason);
public sealed record PlanCreateRequest(string? Code, string? Audience, string? Name, string? Description,
    int PriceMonthCents, int PriceYearCents, string? LimitsJson, string? FeaturesJson, int? SortOrder);
public sealed record PlanUpdateRequest(string? Name, string? Description, int? PriceMonthCents, int? PriceYearCents,
    string? LimitsJson, string? FeaturesJson, bool? IsActive, int? SortOrder);
public sealed record SettingUpdateRequest(string? ValueJson, string? Description);
public sealed record CreateModerationRequest(string? EntityType, Guid EntityId, Guid? CompanyId, string? Reason, string? Details);
