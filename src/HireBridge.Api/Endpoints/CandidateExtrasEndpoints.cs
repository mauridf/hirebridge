using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Application.Matching.Queries;
using HireBridge.Domain.Common;
using HireBridge.Domain.Content;
using HireBridge.Domain.Content.Enums;
using HireBridge.Domain.Identity;
using HireBridge.Domain.Jobs;
using HireBridge.Domain.Jobs.Enums;
using HireBridge.Infrastructure.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Api.Endpoints;

public static class CandidateExtrasEndpoints
{
    private const string DefaultThemeJson =
        "{\"showSummary\":true,\"showExperience\":true,\"showSkills\":true,\"showContact\":false}";

    public static IEndpointRouteBuilder MapCandidateExtrasEndpoints(this IEndpointRouteBuilder app)
    {
        var me = app.MapGroup("/api/v1/candidates/me").WithTags("Candidates").RequireAuthorization();

        // =====================================================================
        // Vagas salvas
        // =====================================================================
        me.MapGet("/saved-jobs", async (HttpContext ctx, HireBridgeDbContext db, ISender sender, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var saved = await db.SavedJobs
                .Where(s => s.UserId == userId)
                .OrderByDescending(s => s.CreatedAt)
                .ToListAsync(ct);

            if (saved.Count == 0)
                return Results.Ok(new { data = Array.Empty<object>() });

            var jobIds = saved.Select(s => s.JobId).Distinct().ToList();
            var jobs = await db.Jobs
                .Include(j => j.Locations)
                .Where(j => jobIds.Contains(j.Id))
                .ToListAsync(ct);

            var companyIds = jobs.Select(j => j.CompanyId).Distinct().ToList();
            var companies = await db.Companies.Where(c => companyIds.Contains(c.Id)).ToListAsync(ct);
            var companyById = companies.ToDictionary(c => c.Id);
            var jobById = jobs.ToDictionary(j => j.Id);

            var scores = new Dictionary<Guid, int>();
            var matchesResult = await sender.Send(new GetCandidateMatchesQuery(userId), ct);
            if (matchesResult.IsSuccess)
            {
                foreach (var m in matchesResult.Value)
                    scores[m.JobId] = m.Score;
            }

            var data = saved
                .Where(s => jobById.ContainsKey(s.JobId))
                .Select(s =>
                {
                    var j = jobById[s.JobId];
                    companyById.TryGetValue(j.CompanyId, out var company);
                    var loc = j.Locations.FirstOrDefault();

                    return new
                    {
                        id = j.Id,
                        jobId = j.Id,
                        jobSlug = j.Slug,
                        title = j.Title,
                        companyName = company?.TradeName ?? "",
                        companySlug = company?.Slug ?? "",
                        city = loc?.City,
                        state = loc?.State,
                        workModel = j.WorkModel.ToString().ToLowerInvariant(),
                        contractType = j.ContractType.ToString().ToLowerInvariant(),
                        salaryMinCents = j.SalaryMinCents,
                        salaryMaxCents = j.SalaryMaxCents,
                        salaryVisible = j.SalaryVisible,
                        matchScore = scores.TryGetValue(j.Id, out var score) ? (int?)score : null,
                        expiresAt = j.ExpiresAt,
                        savedAt = s.CreatedAt
                    };
                })
                .ToList();

            return Results.Ok(new { data });
        });

        me.MapDelete("/saved-jobs/{jobId:guid}", async (Guid jobId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var saved = await db.SavedJobs.FirstOrDefaultAsync(s => s.UserId == userId && s.JobId == jobId, ct);
            if (saved is not null)
            {
                db.SavedJobs.Remove(saved);
                await db.SaveChangesAsync(ct);
            }

            return Results.NoContent();
        });

        me.MapPost("/saved-jobs/{jobId:guid}", async (Guid jobId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var job = await db.Jobs.FirstOrDefaultAsync(j => j.Id == jobId && j.DeletedAt == null, ct);
            if (job is null || job.Status != JobStatus.Published)
                return ToProblem(Error.NotFound("NOT_FOUND", "Vaga não encontrada ou não publicada."));

            var existing = await db.SavedJobs.FirstOrDefaultAsync(s => s.UserId == userId && s.JobId == jobId, ct);
            if (existing is not null)
                return Results.Ok(new { data = new { jobId } });

            db.SavedJobs.Add(SavedJob.Create(userId, jobId));
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/v1/candidates/me/saved-jobs/{jobId}", new { data = new { jobId } });
        });

        // =====================================================================
        // Matches explicados
        // =====================================================================
        me.MapGet("/matches", async (HttpContext ctx, HireBridgeDbContext db, ISender sender, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var result = await sender.Send(new GetCandidateMatchesQuery(userId), ct);
            if (result.IsFailure) return ToProblem(result.Error);

            var matches = result.Value;
            if (matches.Count == 0)
                return Results.Ok(new { data = Array.Empty<object>() });

            var lookup = await LoadJobLookupAsync(db, matches.Select(m => m.JobId), ct);

            var data = matches.Select(m =>
            {
                lookup.Jobs.TryGetValue(m.JobId, out var job);
                var company = job is not null && lookup.Companies.TryGetValue(job.CompanyId, out var c) ? c : null;
                var loc = job?.Locations.FirstOrDefault();
                var b = m.Breakdown;

                var highlights = b.Highlights?.ToList() ?? [];
                var gaps = b.Gaps?.ToList() ?? [];
                var met = b.SkillsEvidence?.Count ?? 0;
                var missing = b.SkillsGaps?.Count ?? 0;

                return new
                {
                    jobId = m.JobId,
                    jobSlug = job?.Slug,
                    jobTitle = job?.Title ?? m.JobTitle,
                    companyName = company?.TradeName ?? m.CompanyName,
                    companySlug = company?.Slug ?? m.CompanySlug,
                    city = loc?.City,
                    state = loc?.State,
                    workModel = job is null ? "" : job.WorkModel.ToString().ToLowerInvariant(),
                    contractType = job is null ? "" : job.ContractType.ToString().ToLowerInvariant(),
                    salaryMinCents = job?.SalaryMinCents,
                    salaryMaxCents = job?.SalaryMaxCents,
                    salaryVisible = job?.SalaryVisible ?? false,
                    score = m.Score,
                    hardFiltersPassed = true,
                    breakdown = new
                    {
                        skills = new { score = b.SkillsScore, met, total = met + missing },
                        experience = new { score = b.ExperienceScore },
                        education = new { score = b.EducationScore },
                        location = new { score = b.LocationScore },
                        salary = new { score = b.SalaryScore },
                        languages = new { score = b.LanguagesScore }
                    },
                    highlights,
                    gaps,
                    suggestion = gaps.FirstOrDefault() ?? "Seu perfil está bem alinhado à vaga. Candidate-se para avançar."
                };
            }).ToList();

            return Results.Ok(new { data });
        });

        // =====================================================================
        // Recomendações
        // =====================================================================
        me.MapGet("/recommendations", async (HttpContext ctx, HireBridgeDbContext db, ISender sender, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var result = await sender.Send(new GetCandidateMatchesQuery(userId), ct);
            if (result.IsFailure) return ToProblem(result.Error);

            var matches = result.Value;
            if (matches.Count == 0)
                return Results.Ok(new { data = Array.Empty<object>() });

            var lookup = await LoadJobLookupAsync(db, matches.Select(m => m.JobId), ct);

            var data = matches
                .OrderByDescending(m => m.Score)
                .Take(30)
                .Select(m =>
                {
                    lookup.Jobs.TryGetValue(m.JobId, out var job);
                    var company = job is not null && lookup.Companies.TryGetValue(job.CompanyId, out var c) ? c : null;
                    var loc = job?.Locations.FirstOrDefault();
                    var b = m.Breakdown;
                    var highlights = b.Highlights?.ToList() ?? [];
                    var gaps = b.Gaps?.ToList() ?? [];

                    return new
                    {
                        id = m.JobId,
                        jobSlug = job?.Slug,
                        title = job?.Title ?? m.JobTitle,
                        companyName = company?.TradeName ?? m.CompanyName,
                        companySlug = company?.Slug ?? m.CompanySlug,
                        city = loc?.City,
                        state = loc?.State,
                        workModel = job is null ? "" : job.WorkModel.ToString().ToLowerInvariant(),
                        contractType = job is null ? "" : job.ContractType.ToString().ToLowerInvariant(),
                        salaryMinCents = job?.SalaryMinCents,
                        salaryMaxCents = job?.SalaryMaxCents,
                        salaryVisible = job?.SalaryVisible ?? false,
                        matchScore = m.Score,
                        reasons = highlights.Take(3).ToList(),
                        attention = gaps.Take(3).ToList()
                    };
                })
                .ToList();

            return Results.Ok(new { data });
        });

        // =====================================================================
        // Alertas de emprego
        // =====================================================================
        me.MapGet("/job-alerts", async (HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var alerts = await db.JobAlerts
                .Where(a => a.UserId == userId)
                .OrderByDescending(a => a.CreatedAt)
                .ToListAsync(ct);

            var data = alerts.Select(a => new
            {
                id = a.Id,
                name = a.Name,
                filters = ParseJsonObject(a.Filters),
                frequency = a.Frequency,
                isActive = a.IsActive,
                lastSentAt = a.LastSentAt,
                createdAt = a.CreatedAt
            }).ToList();

            return Results.Ok(new { data });
        });

        me.MapPost("/job-alerts", async (CreateJobAlertRequest req, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(req.Name))
                return ToProblem(Error.Validation("Nome do alerta é obrigatório."));

            var frequency = NormalizeFrequency(req.Frequency);
            if (frequency is null)
                return ToProblem(Error.Validation("Frequência deve ser instant, daily ou weekly."));

            var filtersJson = SerializeFilters(req.Filters);
            if (filtersJson is null)
                return ToProblem(Error.Validation("Filtros devem ser um objeto JSON."));

            var alert = JobAlert.Create(GetUserId(ctx), req.Name, filtersJson, frequency);
            db.JobAlerts.Add(alert);
            await db.SaveChangesAsync(ct);

            return Results.Created($"/api/v1/candidates/me/job-alerts/{alert.Id}", new { data = new { id = alert.Id } });
        });

        me.MapPatch("/job-alerts/{id:guid}", async (Guid id, UpdateJobAlertRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var alert = await db.JobAlerts.FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId, ct);
            if (alert is null) return ToProblem(Error.NotFound());

            string? frequency = null;
            if (req.Frequency is not null)
            {
                frequency = NormalizeFrequency(req.Frequency);
                if (frequency is null)
                    return ToProblem(Error.Validation("Frequência deve ser instant, daily ou weekly."));
            }

            string? filtersJson = null;
            if (req.Filters.HasValue)
            {
                filtersJson = SerializeFilters(req.Filters);
                if (filtersJson is null)
                    return ToProblem(Error.Validation("Filtros devem ser um objeto JSON."));
            }

            alert.Update(req.Name, filtersJson, frequency, req.IsActive);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        me.MapDelete("/job-alerts/{id:guid}", async (Guid id, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var alert = await db.JobAlerts.FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId, ct);
            if (alert is null) return ToProblem(Error.NotFound());

            db.JobAlerts.Remove(alert);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // =====================================================================
        // Página pública do candidato
        // =====================================================================
        me.MapGet("/page", async (HttpContext ctx, HireBridgeDbContext db, IUserRepository users, CancellationToken ct) =>
        {
            var page = await GetOrCreatePageAsync(db, users, GetUserId(ctx), ct);
            if (page is null) return ToProblem(Error.NotFound());

            var flags = ReadFlags(page.ThemeJson);
            return Results.Ok(new
            {
                data = new
                {
                    slug = page.Slug,
                    headline = page.Headline,
                    about = page.About,
                    isPublished = page.Status == CompanyPageStatus.Published,
                    showSummary = flags.ShowSummary,
                    showExperience = flags.ShowExperience,
                    showSkills = flags.ShowSkills,
                    showContact = flags.ShowContact,
                    viewsCount = page.ViewsCount
                }
            });
        });

        me.MapPut("/page", async (UpdateCandidatePageRequest req, HttpContext ctx, HireBridgeDbContext db,
            IUserRepository users, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var page = await GetOrCreatePageAsync(db, users, userId, ct);
            if (page is null) return ToProblem(Error.NotFound());

            if (!string.IsNullOrWhiteSpace(req.Slug))
            {
                var slug = req.Slug.Trim().ToLowerInvariant();
                if (!Regex.IsMatch(slug, "^[a-z0-9-]{3,60}$"))
                    return ToProblem(Error.Validation("Slug inválido. Use apenas letras minúsculas, números e hífens (3 a 60 caracteres)."));

                var taken = await db.CandidatePages.AnyAsync(p => p.Slug == slug && p.UserId != userId, ct);
                if (taken)
                {
                    return Results.Problem(
                        title: "SLUG_TAKEN",
                        detail: "Este slug já está em uso.",
                        statusCode: StatusCodes.Status409Conflict,
                        extensions: new Dictionary<string, object?> { ["code"] = "SLUG_TAKEN" });
                }

                page.ChangeSlug(slug);
            }

            var flags = ReadFlags(page.ThemeJson);
            var newFlags = new ThemeFlags(
                req.ShowSummary ?? flags.ShowSummary,
                req.ShowExperience ?? flags.ShowExperience,
                req.ShowSkills ?? flags.ShowSkills,
                req.ShowContact ?? flags.ShowContact);

            var themeJson = JsonSerializer.Serialize(new
            {
                showSummary = newFlags.ShowSummary,
                showExperience = newFlags.ShowExperience,
                showSkills = newFlags.ShowSkills,
                showContact = newFlags.ShowContact
            });

            page.UpdateContent(
                req.Headline ?? page.Headline,
                req.About ?? page.About,
                page.SectionsJson,
                themeJson,
                page.SeoJson);

            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        me.MapPost("/page/publish", async (HttpContext ctx, HireBridgeDbContext db, IUserRepository users, CancellationToken ct) =>
        {
            var page = await GetOrCreatePageAsync(db, users, GetUserId(ctx), ct);
            if (page is null) return ToProblem(Error.NotFound());

            page.Publish(DateTime.UtcNow);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        me.MapPost("/page/unpublish", async (HttpContext ctx, HireBridgeDbContext db, IUserRepository users, CancellationToken ct) =>
        {
            var page = await GetOrCreatePageAsync(db, users, GetUserId(ctx), ct);
            if (page is null) return ToProblem(Error.NotFound());

            page.Unpublish();
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // =====================================================================
        // Público (anônimo): perfil público do candidato
        // =====================================================================
        app.MapGet("/api/v1/public/candidates/{slug}", async (string slug, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var normalized = slug.Trim().ToLowerInvariant();
            var page = await db.CandidatePages.FirstOrDefaultAsync(p => p.Slug == normalized, ct);
            if (page is null || page.Status != CompanyPageStatus.Published)
                return ToProblem(Error.NotFound("NOT_FOUND", "Perfil não encontrado."));

            page.IncrementViews();
            await db.SaveChangesAsync(ct);

            var userId = page.UserId;
            var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
            var profile = await db.CandidateProfiles.FirstOrDefaultAsync(p => p.UserId == userId && p.DeletedAt == null, ct);
            var exps = await db.CandidateExperiences
                .Where(e => e.UserId == userId)
                .OrderBy(e => e.SortOrder)
                .ThenByDescending(e => e.StartDate)
                .ToListAsync(ct);
            var edus = await db.CandidateEducations
                .Where(e => e.UserId == userId)
                .OrderByDescending(e => e.EndYear)
                .ToListAsync(ct);
            var candSkills = await db.CandidateSkills.Where(s => s.UserId == userId).ToListAsync(ct);
            var langs = await db.CandidateLanguages.Where(l => l.UserId == userId).ToListAsync(ct);
            var certs = await db.CandidateCertifications
                .Where(c => c.UserId == userId)
                .OrderByDescending(c => c.IssueDate)
                .ToListAsync(ct);

            var skillIds = candSkills.Select(s => s.SkillId).Distinct().ToList();
            var skillCatalog = new List<Skill>();
            if (skillIds.Count > 0)
                skillCatalog = await db.Skills.Where(s => skillIds.Contains(s.Id)).ToListAsync(ct);
            var skillById = skillCatalog.ToDictionary(s => s.Id);

            var flags = ReadFlags(page.ThemeJson);

            var skillsDto = new List<object>();
            if (flags.ShowSkills)
            {
                foreach (var cs in candSkills)
                {
                    skillsDto.Add(new
                    {
                        name = skillById.TryGetValue(cs.SkillId, out var sk) ? sk.Name : "?",
                        level = cs.Level.ToString().ToLowerInvariant()
                    });
                }
            }

            var experiencesDto = new List<object>();
            if (flags.ShowExperience)
            {
                foreach (var e in exps)
                {
                    experiencesDto.Add(new
                    {
                        title = e.Title,
                        companyName = e.CompanyName,
                        startDate = e.StartDate,
                        endDate = e.EndDate,
                        isCurrent = e.IsCurrent,
                        description = e.Description
                    });
                }
            }

            var educationsDto = edus.Select(e => new
            {
                institution = e.Institution,
                degree = e.Degree,
                course = e.FieldOfStudy,
                startYear = e.StartYear,
                endYear = e.EndYear,
                status = e.Status.ToString().ToLowerInvariant()
            }).ToList();

            var languagesDto = langs.Select(l => new
            {
                language = l.Language,
                proficiency = l.Proficiency.ToString().ToLowerInvariant()
            }).ToList();

            var certificationsDto = certs.Select(c => new
            {
                name = c.Name,
                issuer = c.Issuer,
                issueDate = c.IssueDate
            }).ToList();

            object? contact = flags.ShowContact
                ? new { email = user?.Email, phone = user?.PhoneE164 }
                : null;

            return Results.Ok(new
            {
                data = new
                {
                    slug = page.Slug,
                    headline = page.Headline,
                    about = page.About,
                    fullName = user?.FullName ?? "",
                    showContact = flags.ShowContact,
                    contact,
                    profile = new
                    {
                        headline = profile?.Headline,
                        summary = flags.ShowSummary ? profile?.Summary : null,
                        city = profile?.City,
                        state = profile?.State,
                        linkedinUrl = profile?.LinkedinUrl,
                        skills = skillsDto,
                        experiences = experiencesDto,
                        educations = educationsDto,
                        languages = languagesDto,
                        certifications = certificationsDto
                    },
                    viewsCount = page.ViewsCount
                }
            });
        }).WithTags("Public");

        return app;
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------
    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private sealed record JobLookup(
        Dictionary<Guid, Job> Jobs,
        Dictionary<Guid, HireBridge.Domain.Companies.Company> Companies);

    private static async Task<JobLookup> LoadJobLookupAsync(HireBridgeDbContext db, IEnumerable<Guid> jobIds, CancellationToken ct)
    {
        var ids = jobIds.Distinct().ToList();
        var jobs = await db.Jobs
            .Include(j => j.Locations)
            .Where(j => ids.Contains(j.Id))
            .ToListAsync(ct);

        var companyIds = jobs.Select(j => j.CompanyId).Distinct().ToList();
        var companies = await db.Companies.Where(c => companyIds.Contains(c.Id)).ToListAsync(ct);

        return new JobLookup(
            jobs.ToDictionary(j => j.Id),
            companies.ToDictionary(c => c.Id));
    }

    private static string? NormalizeFrequency(string? frequency)
    {
        if (string.IsNullOrWhiteSpace(frequency)) return null;
        var normalized = frequency.Trim().ToLowerInvariant();
        return normalized is "instant" or "daily" or "weekly" ? normalized : null;
    }

    private static string? SerializeFilters(JsonElement? filters)
    {
        if (!filters.HasValue) return "{}";
        var value = filters.Value;
        if (value.ValueKind is JsonValueKind.Undefined or JsonValueKind.Null) return "{}";
        if (value.ValueKind != JsonValueKind.Object) return null;
        return value.GetRawText();
    }

    private static JsonElement ParseJsonObject(string? json)
    {
        try
        {
            using var doc = JsonDocument.Parse(string.IsNullOrWhiteSpace(json) ? "{}" : json);
            return doc.RootElement.Clone();
        }
        catch
        {
            using var empty = JsonDocument.Parse("{}");
            return empty.RootElement.Clone();
        }
    }

    private sealed record ThemeFlags(bool ShowSummary, bool ShowExperience, bool ShowSkills, bool ShowContact);

    private static ThemeFlags ReadFlags(string? themeJson)
    {
        try
        {
            using var doc = JsonDocument.Parse(string.IsNullOrWhiteSpace(themeJson) ? "{}" : themeJson);
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
                return new ThemeFlags(true, true, true, false);

            return new ThemeFlags(
                ReadBool(root, "showSummary", true),
                ReadBool(root, "showExperience", true),
                ReadBool(root, "showSkills", true),
                ReadBool(root, "showContact", false));
        }
        catch
        {
            return new ThemeFlags(true, true, true, false);
        }
    }

    private static bool ReadBool(JsonElement root, string property, bool fallback)
    {
        foreach (var prop in root.EnumerateObject())
        {
            if (!string.Equals(prop.Name, property, StringComparison.OrdinalIgnoreCase)) continue;
            return prop.Value.ValueKind switch
            {
                JsonValueKind.True => true,
                JsonValueKind.False => false,
                _ => fallback
            };
        }
        return fallback;
    }

    private static async Task<CandidatePage?> GetOrCreatePageAsync(
        HireBridgeDbContext db, IUserRepository users, Guid userId, CancellationToken ct)
    {
        var page = await db.CandidatePages.FirstOrDefaultAsync(p => p.UserId == userId, ct);
        if (page is not null) return page;

        var user = await users.GetByIdAsync(userId, ct);
        if (user is null) return null;

        var slug = await GenerateUniqueSlugAsync(db, user, ct);
        page = CandidatePage.Create(userId, slug);
        page.UpdateContent(null, null, "[]", DefaultThemeJson, "{}");
        db.CandidatePages.Add(page);
        await db.SaveChangesAsync(ct);
        return page;
    }

    private static string Slugify(string value)
    {
        var normalized = value.Normalize(NormalizationForm.FormD);
        var chars = normalized
            .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
            .ToArray();
        var slug = Regex.Replace(new string(chars).ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
        return slug;
    }

    private static async Task<string> GenerateUniqueSlugAsync(HireBridgeDbContext db, User user, CancellationToken ct)
    {
        var baseSlug = Slugify(user.FullName);
        if (baseSlug.Length < 3)
            baseSlug = Slugify(user.Email.Split('@')[0]);
        if (baseSlug.Length < 3)
            baseSlug = "candidato";
        if (baseSlug.Length > 60)
            baseSlug = baseSlug[..60].Trim('-');
        if (baseSlug.Length < 3)
            baseSlug = "candidato";

        if (!await db.CandidatePages.AnyAsync(p => p.Slug == baseSlug, ct))
            return baseSlug;

        var idHex = user.Id.ToString("N");
        var suffix = "-" + idHex[..6];
        var prefix = baseSlug.Length + suffix.Length > 60
            ? baseSlug[..(60 - suffix.Length)].TrimEnd('-')
            : baseSlug;
        var candidate = prefix + suffix;

        var attempt = 0;
        while (await db.CandidatePages.AnyAsync(p => p.Slug == candidate, ct) && attempt < 50)
        {
            attempt++;
            suffix = "-" + idHex[..4] + attempt.ToString(CultureInfo.InvariantCulture);
            prefix = baseSlug.Length + suffix.Length > 60
                ? baseSlug[..(60 - suffix.Length)].TrimEnd('-')
                : baseSlug;
            candidate = prefix + suffix;
        }

        return candidate;
    }

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "VALIDATION_ERROR" or "INVALID_TOKEN" => StatusCodes.Status422UnprocessableEntity,
            "TENANT_FORBIDDEN" or "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record CreateJobAlertRequest(string? Name, JsonElement? Filters, string? Frequency);
public sealed record UpdateJobAlertRequest(bool? IsActive, string? Name, string? Frequency, JsonElement? Filters);
public sealed record UpdateCandidatePageRequest(
    string? Slug, string? Headline, string? About,
    bool? ShowSummary, bool? ShowExperience, bool? ShowSkills, bool? ShowContact);
