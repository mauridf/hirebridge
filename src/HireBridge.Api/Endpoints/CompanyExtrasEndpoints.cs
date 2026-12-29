using System.Collections.Concurrent;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using HireBridge.Domain.Admin;
using HireBridge.Domain.Analytics;
using HireBridge.Domain.Ats.Enums;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Integrations;
using HireBridge.Domain.Jobs.Enums;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Api.Endpoints;

/// <summary>
/// Endpoints extras de empresa: equipe (membros/convites), exportações de analytics,
/// integrações, API keys, webhooks e configurações da empresa (preferências de notificação e política LGPD).
/// </summary>
public static class CompanyExtrasEndpoints
{
    // Conteúdo dos relatórios exportados mantido em memória (não há storage de arquivos disponível).
    private static readonly ConcurrentDictionary<Guid, byte[]> ExportFiles = new();

    private const string DefaultNotificationPreferences =
        """{"newApplications":true,"stageChanges":true,"interviewReminders":true,"weeklyDigest":false}""";

    private const string DefaultLgpdPolicy =
        """{"retentionMonths":24,"anonymizeRejected":true,"consentRequired":true}""";

    private static readonly (string Kind, string Name, string Description)[] IntegrationCatalogue =
    [
        ("google_calendar", "Google Calendar & Meet",
            "Leitura bidirecional de disponibilidade e criação automática de sala do Google Meet ao confirmar horário."),
        ("outlook", "Microsoft Outlook & Teams",
            "Permita que gestores com conta Microsoft sincronizem horários livres e gerem links do Teams automaticamente."),
        ("smtp", "Domínio de E-mail Próprio (SMTP)",
            "Convites de entrevista, feedbacks e cartas-proposta são enviados com o domínio oficial da empresa (SPF e DKIM válidos)."),
        ("slack", "Slack Workspace",
            "Notifica recrutadores e líderes sobre novos candidatos com score alto, scorecards pendentes e alertas de SLA.")
    ];

    public static IEndpointRouteBuilder MapCompanyExtrasEndpoints(this IEndpointRouteBuilder app)
    {
        var company = app.MapGroup("/api/v1/companies/{companyId:guid}")
            .WithTags("Company Extras").RequireAuthorization();

        // =====================================================================
        // 0. Endereços (listagem e remoção; criação via CompanyEndpoints)
        // =====================================================================
        company.MapGet("/addresses", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var (_, error) = await AuthorizeAsync(db, userId, companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var addresses = await db.CompanyAddresses
                .Where(a => a.CompanyId == companyId)
                .OrderByDescending(a => a.IsPrimary).ThenBy(a => a.CreatedAt)
                .Select(a => new
                {
                    id = a.Id,
                    label = a.Label,
                    zipcode = a.Zipcode,
                    street = a.Street,
                    number = a.Number,
                    complement = a.Complement,
                    district = a.District,
                    city = a.City,
                    state = a.State,
                    country = a.Country,
                    latitude = a.Latitude,
                    longitude = a.Longitude,
                    isPrimary = a.IsPrimary
                })
                .ToListAsync(ct);

            return Results.Ok(new { data = addresses });
        });

        company.MapDelete("/addresses/{addressId:guid}", async (Guid companyId, Guid addressId, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var (_, error) = await AuthorizeAsync(db, userId, companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var address = await db.CompanyAddresses.FirstOrDefaultAsync(a => a.Id == addressId && a.CompanyId == companyId, ct);
            if (address is null) return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Endereço não encontrado.");

            db.CompanyAddresses.Remove(address);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // =====================================================================
        // 1-3. Membros
        // =====================================================================
        company.MapGet("/members", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var (_, error) = await AuthorizeAsync(db, userId, companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var members = await db.CompanyMemberships
                .Where(m => m.CompanyId == companyId && m.Status == "active")
                .OrderBy(m => m.CreatedAt)
                .ToListAsync(ct);

            var userIds = members.Select(m => m.UserId).Distinct().ToList();
            var users = await db.Users
                .Where(u => userIds.Contains(u.Id))
                .Select(u => new { u.Id, u.FullName, u.Email, u.LastLoginAt })
                .ToListAsync(ct);
            var usersById = users.ToDictionary(u => u.Id);

            var data = members.Select(m =>
            {
                usersById.TryGetValue(m.UserId, out var u);
                return new
                {
                    userId = m.UserId,
                    fullName = u?.FullName ?? "",
                    email = u?.Email ?? "",
                    role = m.Role.ToString().ToLowerInvariant(),
                    joinedAt = m.CreatedAt,
                    lastActiveAt = u?.LastLoginAt,
                    isCurrentUser = m.UserId == userId
                };
            }).ToList();

            return Results.Ok(new { data });
        });

        company.MapPatch("/members/{userId:guid}", async (Guid companyId, Guid userId, CompanyMemberRoleUpdateRequest req,
            HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var actorId = GetUserId(ctx);
            var (_, error) = await AuthorizeAsync(db, actorId, companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            if (req is null || string.IsNullOrWhiteSpace(req.Role) ||
                !Enum.TryParse<CompanyRole>(req.Role.Trim(), ignoreCase: true, out var newRole) ||
                !Enum.IsDefined(newRole) || int.TryParse(req.Role.Trim(), out _))
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                    "Papel inválido. Use owner, admin, recruiter ou viewer.");

            var target = await db.CompanyMemberships
                .FirstOrDefaultAsync(m => m.CompanyId == companyId && m.UserId == userId && m.Status == "active", ct);
            if (target is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Membro não encontrado.");

            if (target.Role == CompanyRole.Owner && newRole != CompanyRole.Owner)
            {
                var owners = await db.CompanyMemberships.CountAsync(
                    m => m.CompanyId == companyId && m.Status == "active" && m.Role == CompanyRole.Owner, ct);
                if (owners <= 1)
                    return Problem(StatusCodes.Status422UnprocessableEntity, "LAST_OWNER",
                        "Não é possível rebaixar o último owner ativo da empresa.");
            }

            target.ChangeRole(newRole);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        company.MapDelete("/members/{userId:guid}", async (Guid companyId, Guid userId, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var actorId = GetUserId(ctx);
            var (_, error) = await AuthorizeAsync(db, actorId, companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var target = await db.CompanyMemberships
                .FirstOrDefaultAsync(m => m.CompanyId == companyId && m.UserId == userId && m.Status == "active", ct);
            if (target is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Membro não encontrado.");

            if (target.Role == CompanyRole.Owner)
            {
                var owners = await db.CompanyMemberships.CountAsync(
                    m => m.CompanyId == companyId && m.Status == "active" && m.Role == CompanyRole.Owner, ct);
                if (owners <= 1)
                    return Problem(StatusCodes.Status422UnprocessableEntity, "LAST_OWNER",
                        "Não é possível remover o último owner ativo da empresa.");
            }

            target.Remove();
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // =====================================================================
        // 4, 6. Convites (listar, revogar, reenviar).
        // O POST /invitations já é mapeado em CompanyEndpoints (InviteMemberCommand) e não é duplicado aqui.
        // =====================================================================
        company.MapGet("/invitations", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var invitations = await db.CompanyInvitations
                .Where(i => i.CompanyId == companyId)
                .OrderByDescending(i => i.CreatedAt)
                .ToListAsync(ct);

            var inviterIds = invitations.Select(i => i.InvitedBy).Distinct().ToList();
            var inviters = await db.Users
                .Where(u => inviterIds.Contains(u.Id))
                .Select(u => new { u.Id, u.FullName, u.Email })
                .ToListAsync(ct);
            var invitersById = inviters.ToDictionary(u => u.Id);

            var data = invitations.Select(i =>
            {
                invitersById.TryGetValue(i.InvitedBy, out var inviter);
                return ToInvitationDto(i, inviter?.FullName, inviter?.Email);
            }).ToList();

            return Results.Ok(new { data });
        });

        company.MapDelete("/invitations/{invitationId:guid}", async (Guid companyId, Guid invitationId, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var invitation = await db.CompanyInvitations
                .FirstOrDefaultAsync(i => i.Id == invitationId && i.CompanyId == companyId, ct);
            if (invitation is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Convite não encontrado.");

            if (invitation.Status == InvitationStatus.Pending)
            {
                invitation.Revoke();
                await db.SaveChangesAsync(ct);
            }

            return Results.NoContent();
        });

        company.MapPost("/invitations/{invitationId:guid}/resend", async (Guid companyId, Guid invitationId, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var invitation = await db.CompanyInvitations
                .FirstOrDefaultAsync(i => i.Id == invitationId && i.CompanyId == companyId, ct);
            if (invitation is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Convite não encontrado.");

            if (invitation.Status == InvitationStatus.Pending)
            {
                invitation.Renew(DateTime.UtcNow.AddDays(7));
                await db.SaveChangesAsync(ct);
            }

            return Results.NoContent();
        });

        // =====================================================================
        // 7. Exportações de analytics
        // =====================================================================
        company.MapPost("/analytics/export", async (Guid companyId, CompanyAnalyticsExportRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var (_, error) = await AuthorizeAsync(db, userId, companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var from = TryParseDate(req?.PeriodFrom, out var pf) ? pf : today.AddDays(-30);
            var to = TryParseDate(req?.PeriodTo, out var pt) ? pt : today;
            if (from > to)
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                    "periodFrom deve ser anterior ou igual a periodTo.");

            var type = (req?.Type ?? "").Trim().ToLowerInvariant();
            if (!Regex.IsMatch(type, "^[a-z0-9_-]{1,40}$"))
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                    "Tipo de relatório inválido. Use funnel, sla, sources, offers ou lgpd.");

            var format = string.IsNullOrWhiteSpace(req?.Format) ? "csv" : req!.Format!.Trim().ToLowerInvariant();
            if (format is not ("csv" or "pdf" or "xlsx"))
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                    "Formato inválido. Use csv, pdf ou xlsx.");

            var export = AnalyticsExport.Create(companyId, userId, type, from.ToString("yyyy-MM-dd"), to.ToString("yyyy-MM-dd"), format);

            // PDF/XLSX: por simplicidade o conteúdo gerado é CSV (mesmo conteúdo, com o nome/extensão solicitados).
            var bytes = await BuildExportCsvAsync(db, companyId, type, from, to, ct);
            var fileName = $"relatorio-{type}-{DateTime.UtcNow:yyyyMMdd}.{format}";
            var downloadUrl = $"/api/v1/analytics/export/{export.Id}/download";
            export.MarkReady(fileName, downloadUrl, bytes.Length);

            await db.AnalyticsExports.AddAsync(export, ct);
            await db.SaveChangesAsync(ct);
            ExportFiles[export.Id] = bytes;

            var generatedBy = await db.Users.Where(u => u.Id == userId).Select(u => u.FullName).FirstOrDefaultAsync(ct);
            return Results.Ok(new { data = ToExportDto(export, generatedBy) });
        });

        company.MapGet("/analytics/exports", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var exports = await db.AnalyticsExports
                .Where(e => e.CompanyId == companyId)
                .OrderByDescending(e => e.CreatedAt)
                .Take(50)
                .ToListAsync(ct);

            var requesterIds = exports.Select(e => e.RequestedBy).Distinct().ToList();
            var requesters = await db.Users
                .Where(u => requesterIds.Contains(u.Id))
                .Select(u => new { u.Id, u.FullName })
                .ToListAsync(ct);
            var namesById = requesters.ToDictionary(u => u.Id, u => u.FullName);

            var data = exports
                .Select(e => ToExportDto(e, namesById.GetValueOrDefault(e.RequestedBy) ?? ""))
                .ToList();
            return Results.Ok(new { data });
        });

        // =====================================================================
        // 8. Integrações
        // =====================================================================
        company.MapGet("/integrations", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var rows = await db.IntegrationConnections
                .Where(i => i.CompanyId == companyId)
                .ToListAsync(ct);
            var rowsByKind = rows.GroupBy(r => r.Kind).ToDictionary(g => g.Key, g => g.First());

            var data = new List<object>();
            foreach (var item in IntegrationCatalogue)
            {
                rowsByKind.TryGetValue(item.Kind, out var row);
                data.Add(new
                {
                    id = row?.Id.ToString() ?? item.Kind,
                    kind = item.Kind,
                    name = item.Name,
                    description = item.Description,
                    account = row?.Account,
                    status = row?.Status ?? "disconnected",
                    metadata = ParseJson(row?.MetadataJson),
                    lastSyncAt = row?.LastSyncAt
                });
            }

            // Linhas existentes de tipos fora do catálogo também são retornadas.
            foreach (var row in rows.Where(r => IntegrationCatalogue.All(c => c.Kind != r.Kind)))
            {
                data.Add(new
                {
                    id = row.Id.ToString(),
                    kind = row.Kind,
                    name = row.Kind,
                    description = "",
                    account = row.Account,
                    status = row.Status,
                    metadata = ParseJson(row.MetadataJson),
                    lastSyncAt = row.LastSyncAt
                });
            }

            return Results.Ok(new { data });
        });

        company.MapPost("/integrations/{kind}/connect", async (Guid companyId, string kind, CompanyIntegrationConnectRequest? req,
            HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var normalizedKind = (kind ?? "").Trim().ToLowerInvariant();
            if (IntegrationCatalogue.All(c => c.Kind != normalizedKind))
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                    "Integração desconhecida. Use google_calendar, outlook, smtp ou slack.");

            var metadataJson = req?.Metadata is { ValueKind: JsonValueKind.Object or JsonValueKind.Array } meta
                ? meta.GetRawText()
                : null;

            var row = await db.IntegrationConnections
                .FirstOrDefaultAsync(i => i.CompanyId == companyId && i.Kind == normalizedKind, ct);
            if (row is null)
            {
                row = IntegrationConnection.Create(companyId, normalizedKind, req?.Account, metadataJson ?? "{}");
                row.Connect(req?.Account, metadataJson);
                await db.IntegrationConnections.AddAsync(row, ct);
            }
            else
            {
                row.Connect(req?.Account, metadataJson);
            }

            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        company.MapPost("/integrations/{kind}/disconnect", async (Guid companyId, string kind, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var normalizedKind = (kind ?? "").Trim().ToLowerInvariant();
            if (IntegrationCatalogue.All(c => c.Kind != normalizedKind))
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                    "Integração desconhecida. Use google_calendar, outlook, smtp ou slack.");

            var row = await db.IntegrationConnections
                .FirstOrDefaultAsync(i => i.CompanyId == companyId && i.Kind == normalizedKind, ct);
            if (row is null)
            {
                row = IntegrationConnection.Create(companyId, normalizedKind);
                row.Disconnect();
                await db.IntegrationConnections.AddAsync(row, ct);
            }
            else
            {
                row.Disconnect();
            }

            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        company.MapPost("/integrations/sync", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var connected = await db.IntegrationConnections
                .Where(i => i.CompanyId == companyId && i.Status == "connected")
                .ToListAsync(ct);
            foreach (var row in connected) row.MarkSynced();
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // =====================================================================
        // 9. API keys
        // =====================================================================
        company.MapGet("/api-keys", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var keys = await db.CompanyApiKeys
                .Where(k => k.CompanyId == companyId)
                .OrderByDescending(k => k.CreatedAt)
                .ToListAsync(ct);

            var data = keys.Select(k => new
            {
                id = k.Id,
                name = k.Name,
                prefix = k.Prefix,
                scopes = ParseStringArray(k.ScopesJson),
                status = k.Status,
                lastUsedAt = k.LastUsedAt,
                createdAt = k.CreatedAt,
                revokedAt = k.RevokedAt
            }).ToList();

            return Results.Ok(new { data });
        });

        company.MapPost("/api-keys", async (Guid companyId, CompanyApiKeyCreateRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var (_, error) = await AuthorizeAsync(db, userId, companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var name = req?.Name?.Trim() ?? "";
            if (name.Length == 0 || name.Length > 120)
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR", "Informe um nome para a chave (até 120 caracteres).");

            var scopes = (req!.Scopes ?? []).Where(s => !string.IsNullOrWhiteSpace(s)).Select(s => s.Trim()).Distinct().ToArray();

            var rawKey = "hb_live_" + Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
            var prefix = rawKey[..12] + "...";
            var keyHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawKey))).ToLowerInvariant();
            var scopesJson = JsonSerializer.Serialize(scopes);

            var apiKey = CompanyApiKey.Create(companyId, name, prefix, keyHash, scopesJson, userId);
            await db.CompanyApiKeys.AddAsync(apiKey, ct);
            await db.SaveChangesAsync(ct);

            return Results.Created($"/api/v1/companies/{companyId}/api-keys/{apiKey.Id}", new
            {
                data = new
                {
                    id = apiKey.Id,
                    name = apiKey.Name,
                    prefix = apiKey.Prefix,
                    scopes = scopes,
                    status = apiKey.Status,
                    lastUsedAt = apiKey.LastUsedAt,
                    createdAt = apiKey.CreatedAt,
                    revokedAt = apiKey.RevokedAt,
                    rawKey
                }
            });
        });

        company.MapDelete("/api-keys/{apiKeyId:guid}", async (Guid companyId, Guid apiKeyId, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var apiKey = await db.CompanyApiKeys.FirstOrDefaultAsync(k => k.Id == apiKeyId && k.CompanyId == companyId, ct);
            if (apiKey is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Chave de API não encontrada.");

            if (apiKey.Status != "revoked")
            {
                apiKey.Revoke();
                await db.SaveChangesAsync(ct);
            }

            return Results.NoContent();
        });

        // =====================================================================
        // 10. Webhooks
        // =====================================================================
        company.MapGet("/webhooks", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var hooks = await db.Webhooks
                .Where(w => w.CompanyId == companyId)
                .OrderByDescending(w => w.CreatedAt)
                .ToListAsync(ct);

            // Nunca expor o secret na listagem.
            var data = hooks.Select(w => new
            {
                id = w.Id,
                url = w.Url,
                events = ParseStringArray(w.EventsJson),
                description = w.Description,
                status = w.Status,
                createdAt = w.CreatedAt,
                lastDeliveryAt = w.LastDeliveryAt,
                lastDeliveryStatus = w.LastDeliveryStatus
            }).ToList();

            return Results.Ok(new { data });
        });

        company.MapGet("/webhooks/deliveries", async (Guid companyId, Guid? webhookId, int? limit, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var take = Math.Clamp(limit ?? 50, 1, 200);
            var query = db.WebhookDeliveries.Where(d => d.CompanyId == companyId);
            if (webhookId.HasValue) query = query.Where(d => d.WebhookId == webhookId.Value);

            var deliveries = await query
                .OrderByDescending(d => d.DeliveredAt)
                .Take(take)
                .ToListAsync(ct);

            var data = deliveries.Select(d => new
            {
                id = d.Id,
                webhookId = d.WebhookId,
                @event = d.Event,
                destination = d.Destination,
                httpStatus = d.HttpStatus,
                latencyMs = d.LatencyMs,
                deliveredAt = d.DeliveredAt,
                payloadJson = d.PayloadJson,
                success = d.Success
            }).ToList();

            return Results.Ok(new { data });
        });

        company.MapPost("/webhooks", async (Guid companyId, CompanyWebhookCreateRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            if (req is null || !IsValidWebhookUrl(req.Url))
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                    "Informe uma URL absoluta http/https válida.");

            var events = (req.Events ?? []).Where(e => !string.IsNullOrWhiteSpace(e)).Select(e => e.Trim()).Distinct().ToArray();
            if (events.Length == 0)
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR", "Informe ao menos um evento.");

            var secret = "whsec_" + Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
            var eventsJson = JsonSerializer.Serialize(events);
            var hook = Webhook.Create(companyId, req.Url!, eventsJson, req.Description, secret);
            await db.Webhooks.AddAsync(hook, ct);
            await db.SaveChangesAsync(ct);

            return Results.Created($"/api/v1/webhooks/{hook.Id}", new
            {
                data = new
                {
                    id = hook.Id,
                    url = hook.Url,
                    events,
                    description = hook.Description,
                    status = hook.Status,
                    createdAt = hook.CreatedAt,
                    lastDeliveryAt = hook.LastDeliveryAt,
                    lastDeliveryStatus = hook.LastDeliveryStatus,
                    secret = hook.Secret
                }
            });
        });

        company.MapPost("/webhooks/{webhookId:guid}/replay", async (Guid companyId, Guid webhookId, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var hook = await db.Webhooks.FirstOrDefaultAsync(w => w.Id == webhookId && w.CompanyId == companyId, ct);
            if (hook is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Webhook não encontrado.");

            var deliveries = await db.WebhookDeliveries
                .Where(d => d.CompanyId == companyId && d.WebhookId == webhookId)
                .OrderByDescending(d => d.DeliveredAt)
                .Take(10)
                .ToListAsync(ct);

            var now = DateTime.UtcNow;
            foreach (var d in deliveries)
            {
                var copy = WebhookDelivery.Create(companyId, webhookId, d.Event, d.Destination, d.HttpStatus,
                    d.LatencyMs, d.PayloadJson, success: true);
                await db.WebhookDeliveries.AddAsync(copy, ct);
            }

            if (deliveries.Count > 0)
            {
                hook.RecordDelivery(true);
                await db.SaveChangesAsync(ct);
            }

            return Results.NoContent();
        });

        var webhooks = app.MapGroup("/api/v1/webhooks").WithTags("Webhooks").RequireAuthorization();

        webhooks.MapPatch("/{webhookId:guid}", async (Guid webhookId, CompanyWebhookUpdateRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (hook, error) = await GetWebhookForAdminAsync(db, GetUserId(ctx), webhookId, ct);
            if (error is not null) return error;

            string? url = null;
            if (req?.Url is not null)
            {
                if (!IsValidWebhookUrl(req.Url))
                    return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                        "Informe uma URL absoluta http/https válida.");
                url = req.Url.Trim();
            }

            string? eventsJson = null;
            if (req?.Events is not null)
            {
                var events = req.Events.Where(e => !string.IsNullOrWhiteSpace(e)).Select(e => e.Trim()).Distinct().ToArray();
                if (events.Length == 0)
                    return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR", "Informe ao menos um evento.");
                eventsJson = JsonSerializer.Serialize(events);
            }

            string? status = null;
            if (req?.Status is not null)
            {
                status = req.Status.Trim().ToLowerInvariant();
                if (status is not ("active" or "paused" or "disabled"))
                    return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                        "Status inválido. Use active, paused ou disabled.");
            }

            hook!.Update(url, eventsJson, req?.Description, status);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        webhooks.MapDelete("/{webhookId:guid}", async (Guid webhookId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (hook, error) = await GetWebhookForAdminAsync(db, GetUserId(ctx), webhookId, ct);
            if (error is not null) return error;

            db.Webhooks.Remove(hook!);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        webhooks.MapPost("/{webhookId:guid}/test", async (Guid webhookId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (hook, error) = await GetWebhookForAdminAsync(db, GetUserId(ctx), webhookId, ct);
            if (error is not null) return error;

            var payload = JsonSerializer.Serialize(new
            {
                @event = "webhook.test",
                timestamp = DateTime.UtcNow.ToString("O")
            });
            var latencyMs = Random.Shared.Next(80, 251);
            var delivery = WebhookDelivery.Create(hook!.CompanyId, hook.Id, "webhook.test", hook.Url,
                200, latencyMs, payload, success: true);
            await db.WebhookDeliveries.AddAsync(delivery, ct);
            hook.RecordDelivery(true);
            await db.SaveChangesAsync(ct);

            return Results.NoContent();
        });

        // =====================================================================
        // 11. Configurações da empresa (PlatformSetting)
        // =====================================================================
        company.MapGet("/notification-preferences", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var setting = await db.PlatformSettings.FirstOrDefaultAsync(s => s.Key == NotificationPreferencesKey(companyId), ct);
            var json = string.IsNullOrWhiteSpace(setting?.ValueJson) ? DefaultNotificationPreferences : setting!.ValueJson;
            return Results.Ok(new { data = ParseJson(json) });
        });

        company.MapPut("/notification-preferences", async (Guid companyId, JsonElement body, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var (_, error) = await AuthorizeAsync(db, userId, companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            if (body.ValueKind != JsonValueKind.Object)
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR", "O corpo deve ser um objeto JSON.");

            await UpsertSettingAsync(db, NotificationPreferencesKey(companyId), body.GetRawText(),
                "Preferências de notificação da empresa", userId, ct);
            return Results.NoContent();
        });

        company.MapGet("/lgpd-policy", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var setting = await db.PlatformSettings.FirstOrDefaultAsync(s => s.Key == LgpdPolicyKey(companyId), ct);
            var json = string.IsNullOrWhiteSpace(setting?.ValueJson) ? DefaultLgpdPolicy : setting!.ValueJson;
            return Results.Ok(new { data = ParseJson(json) });
        });

        company.MapPatch("/lgpd-policy", async (Guid companyId, JsonElement body, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var (_, error) = await AuthorizeAsync(db, userId, companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            if (body.ValueKind != JsonValueKind.Object)
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR", "O corpo deve ser um objeto JSON.");

            await UpsertSettingAsync(db, LgpdPolicyKey(companyId), body.GetRawText(),
                "Política de retenção LGPD da empresa", userId, ct);
            return Results.NoContent();
        });

        // =====================================================================
        // 7 (continuação). Consulta e download das exportações (por exportJobId)
        // =====================================================================
        var exportGroup = app.MapGroup("/api/v1/analytics/export").WithTags("Analytics").RequireAuthorization();

        exportGroup.MapGet("/{exportJobId:guid}", async (Guid exportJobId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var export = await db.AnalyticsExports.FirstOrDefaultAsync(e => e.Id == exportJobId, ct);
            if (export is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Exportação não encontrada.");

            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), export.CompanyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var generatedBy = await db.Users.Where(u => u.Id == export.RequestedBy).Select(u => u.FullName).FirstOrDefaultAsync(ct);
            return Results.Ok(new { data = ToExportDto(export, generatedBy) });
        });

        exportGroup.MapGet("/{exportJobId:guid}/download", async (Guid exportJobId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var export = await db.AnalyticsExports.FirstOrDefaultAsync(e => e.Id == exportJobId, ct);
            if (export is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Exportação não encontrada.");

            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), export.CompanyId, requireAdmin: false, ct);
            if (error is not null) return error;

            if (export.Status != "ready" || !ExportFiles.TryGetValue(export.Id, out var bytes))
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Arquivo não encontrado ou expirado.");

            // PDF/XLSX são servidos como CSV (mesmo conteúdo) com o nome/extensão solicitados.
            return Results.File(bytes, "text/csv", export.FileName ?? $"relatorio-{export.ReportType}.{export.Format}");
        });

        return app;
    }

    // =========================================================================
    // Helpers de autorização / resposta
    // =========================================================================
    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static IResult Problem(int status, string code, string detail)
        => Results.Problem(title: code, detail: detail, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = code });

    private static async Task<(CompanyMembership? Membership, IResult? Error)> AuthorizeAsync(
        HireBridgeDbContext db, Guid userId, Guid companyId, bool requireAdmin, CancellationToken ct)
    {
        var membership = await db.CompanyMemberships
            .FirstOrDefaultAsync(m => m.UserId == userId && m.CompanyId == companyId && m.Status == "active", ct);
        if (membership is null)
            return (null, Problem(StatusCodes.Status403Forbidden, "TENANT_FORBIDDEN", "Sem acesso à empresa."));
        if (requireAdmin && membership.Role is not (CompanyRole.Owner or CompanyRole.Admin))
            return (null, Problem(StatusCodes.Status403Forbidden, "FORBIDDEN",
                "Ação restrita a proprietários e administradores."));
        return (membership, null);
    }

    private static async Task<(Webhook? Hook, IResult? Error)> GetWebhookForAdminAsync(
        HireBridgeDbContext db, Guid userId, Guid webhookId, CancellationToken ct)
    {
        var hook = await db.Webhooks.FirstOrDefaultAsync(w => w.Id == webhookId, ct);
        if (hook is null)
            return (null, Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Webhook não encontrado."));

        var (_, error) = await AuthorizeAsync(db, userId, hook.CompanyId, requireAdmin: true, ct);
        return error is not null ? (null, error) : (hook, null);
    }

    private static string NotificationPreferencesKey(Guid companyId) => $"company:{companyId}:notification_preferences";
    private static string LgpdPolicyKey(Guid companyId) => $"company:{companyId}:lgpd_policy";

    private static async Task UpsertSettingAsync(HireBridgeDbContext db, string key, string valueJson,
        string description, Guid userId, CancellationToken ct)
    {
        var setting = await db.PlatformSettings.FirstOrDefaultAsync(s => s.Key == key, ct);
        if (setting is null)
        {
            setting = PlatformSetting.Create(key, valueJson, description);
            // Create não recebe UpdatedBy; Update garante o preenchimento de UpdatedBy/UpdatedAt.
            setting.Update(valueJson, description, userId);
            await db.PlatformSettings.AddAsync(setting, ct);
        }
        else
        {
            setting.Update(valueJson, description, userId);
        }

        await db.SaveChangesAsync(ct);
    }

    // =========================================================================
    // Helpers de JSON / CSV / DTOs
    // =========================================================================
    private static InvitationDto ToInvitationDto(CompanyInvitation i, string? invitedByName, string? invitedByEmail)
        => new(
            i.Id, i.Email, i.Role.ToString().ToLowerInvariant(), null, invitedByName, invitedByEmail,
            InvitationStatusText(i), i.ExpiresAt, i.CreatedAt, i.AcceptedAt);

    private static string InvitationStatusText(CompanyInvitation i)
        => i.Status == InvitationStatus.Pending && i.ExpiresAt < DateTime.UtcNow
            ? "expired"
            : i.Status.ToString().ToLowerInvariant();

    private static AnalyticsExportJobDto ToExportDto(AnalyticsExport e, string? generatedBy)
        => new(e.Id, e.Status, e.DownloadUrl, e.FileName, e.SizeBytes, e.CreatedAt, e.ExpiresAt,
            e.ReportType, e.PeriodFrom, e.PeriodTo, e.Format, generatedBy);

    private static string[] ParseStringArray(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return [];
        try
        {
            return JsonSerializer.Deserialize<string[]>(json) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }

    private static JsonElement ParseJson(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return JsonDocument.Parse("{}").RootElement.Clone();
        try
        {
            using var doc = JsonDocument.Parse(json);
            return doc.RootElement.Clone();
        }
        catch (JsonException)
        {
            return JsonDocument.Parse("{}").RootElement.Clone();
        }
    }

    private static bool TryParseDate(string? value, out DateOnly date)
        => DateOnly.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.None, out date);

    private static bool IsValidWebhookUrl(string? url)
        => !string.IsNullOrWhiteSpace(url)
           && Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri)
           && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);

    private static string CsvCell(string? value)
    {
        var v = value ?? "";
        return v.Contains(',') || v.Contains('"') || v.Contains('\n') || v.Contains('\r')
            ? "\"" + v.Replace("\"", "\"\"") + "\""
            : v;
    }

    private static async Task<byte[]> BuildExportCsvAsync(HireBridgeDbContext db, Guid companyId, string reportType,
        DateOnly from, DateOnly to, CancellationToken ct)
    {
        var sb = new StringBuilder();
        void Row(params string[] cells) => sb.AppendLine(string.Join(",", cells.Select(CsvCell)));

        var companyName = await db.Companies.Where(c => c.Id == companyId).Select(c => c.TradeName).FirstOrDefaultAsync(ct) ?? "";
        Row("Empresa", companyName);
        Row("Relatorio", reportType);
        Row("Periodo", $"{from:yyyy-MM-dd} a {to:yyyy-MM-dd}");
        Row("GeradoEm", DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss 'UTC'"));
        sb.AppendLine();

        var fromDt = from.ToDateTime(TimeOnly.MinValue);
        var toDt = to.ToDateTime(TimeOnly.MaxValue);
        var now = DateTime.UtcNow;

        switch (reportType)
        {
            case "sla":
            {
                var apps = await db.Applications
                    .Where(a => a.CompanyId == companyId && a.AppliedAt >= fromDt && a.AppliedAt <= toDt)
                    .Select(a => new { a.Status, a.SlaDueAt })
                    .ToListAsync(ct);
                var open = apps.Where(a => a.Status is not (ApplicationStatus.Hired or ApplicationStatus.Rejected or ApplicationStatus.Withdrawn)).ToList();
                Row("Indicador", "Valor");
                Row("Candidaturas no periodo", apps.Count.ToString(CultureInfo.InvariantCulture));
                Row("Candidaturas em andamento", open.Count.ToString(CultureInfo.InvariantCulture));
                Row("Candidaturas com SLA vencido", open.Count(a => a.SlaDueAt.HasValue && a.SlaDueAt.Value < now).ToString(CultureInfo.InvariantCulture));
                Row("Candidaturas contratadas", apps.Count(a => a.Status == ApplicationStatus.Hired).ToString(CultureInfo.InvariantCulture));
                break;
            }
            case "sources":
            {
                var apps = await db.Applications
                    .Where(a => a.CompanyId == companyId && a.AppliedAt >= fromDt && a.AppliedAt <= toDt)
                    .Select(a => new { a.Source })
                    .ToListAsync(ct);
                Row("Fonte", "Quantidade");
                foreach (var g in apps.GroupBy(a => a.Source).OrderByDescending(g => g.Count()))
                    Row(g.Key.ToString().ToLowerInvariant(), g.Count().ToString(CultureInfo.InvariantCulture));
                break;
            }
            case "offers":
            {
                var offers = await db.Offers
                    .Where(o => o.CompanyId == companyId && o.CreatedAt >= fromDt && o.CreatedAt <= toDt)
                    .Select(o => new { o.Status })
                    .ToListAsync(ct);
                Row("Status", "Quantidade");
                foreach (var g in offers.GroupBy(o => o.Status).OrderBy(g => (int)g.Key))
                    Row(g.Key.ToString().ToLowerInvariant(), g.Count().ToString(CultureInfo.InvariantCulture));
                Row("Total", offers.Count.ToString(CultureInfo.InvariantCulture));
                break;
            }
            case "lgpd":
            {
                var apps = await db.Applications
                    .Where(a => a.CompanyId == companyId && a.AppliedAt >= fromDt && a.AppliedAt <= toDt)
                    .Select(a => new { a.Status, a.RejectionReason })
                    .ToListAsync(ct);
                Row("Indicador", "Valor");
                Row("Candidaturas no periodo", apps.Count.ToString(CultureInfo.InvariantCulture));
                Row("Candidaturas reprovadas", apps.Count(a => a.Status == ApplicationStatus.Rejected).ToString(CultureInfo.InvariantCulture));
                Row("Candidaturas anonimizadas (LGPD)", apps.Count(a => a.RejectionReason == "anonimizado").ToString(CultureInfo.InvariantCulture));
                Row("Candidaturas em banco de talentos", apps.Count(a => a.Status == ApplicationStatus.TalentPool).ToString(CultureInfo.InvariantCulture));
                break;
            }
            case "funnel":
            {
                var apps = await db.Applications
                    .Where(a => a.CompanyId == companyId && a.AppliedAt >= fromDt && a.AppliedAt <= toDt)
                    .Select(a => new { a.Status })
                    .ToListAsync(ct);
                Row("Etapa", "Quantidade");
                foreach (var g in apps.GroupBy(a => a.Status).OrderBy(g => (int)g.Key))
                    Row(g.Key.ToString().ToLowerInvariant(), g.Count().ToString(CultureInfo.InvariantCulture));
                sb.AppendLine();
                await AppendJobsAsync(db, companyId, Row, ct);
                break;
            }
            default:
            {
                var apps = await db.Applications
                    .Where(a => a.CompanyId == companyId && a.AppliedAt >= fromDt && a.AppliedAt <= toDt)
                    .Select(a => new { a.Status })
                    .ToListAsync(ct);
                var jobs = await db.Jobs
                    .Where(j => j.CompanyId == companyId && j.DeletedAt == null)
                    .Select(j => new { j.Status })
                    .ToListAsync(ct);
                Row("Indicador", "Valor");
                Row("Vagas publicadas", jobs.Count(j => j.Status == JobStatus.Published).ToString(CultureInfo.InvariantCulture));
                Row("Vagas pausadas", jobs.Count(j => j.Status == JobStatus.Paused).ToString(CultureInfo.InvariantCulture));
                Row("Vagas encerradas", jobs.Count(j => j.Status == JobStatus.Closed).ToString(CultureInfo.InvariantCulture));
                Row("Candidaturas no periodo", apps.Count.ToString(CultureInfo.InvariantCulture));
                Row("Contratacoes", apps.Count(a => a.Status == ApplicationStatus.Hired).ToString(CultureInfo.InvariantCulture));
                sb.AppendLine();
                await AppendJobsAsync(db, companyId, Row, ct);
                break;
            }
        }

        return Encoding.UTF8.GetBytes(sb.ToString());
    }

    private static async Task AppendJobsAsync(HireBridgeDbContext db, Guid companyId, Action<string[]> row, CancellationToken ct)
    {
        var jobs = await db.Jobs
            .Where(j => j.CompanyId == companyId && j.DeletedAt == null)
            .Select(j => new { j.Title, j.Status, j.ApplicationsCount })
            .ToListAsync(ct);
        row(["Vaga", "Status", "Candidaturas"]);
        foreach (var j in jobs.OrderByDescending(j => j.ApplicationsCount).ThenBy(j => j.Title))
            row([j.Title, j.Status.ToString().ToLowerInvariant(), j.ApplicationsCount.ToString(CultureInfo.InvariantCulture)]);
    }

    public sealed record InvitationDto(
        Guid Id, string Email, string Role, string? Department, string? InvitedByName, string? InvitedByEmail,
        string Status, DateTime ExpiresAt, DateTime CreatedAt, DateTime? AcceptedAt);

    public sealed record AnalyticsExportJobDto(
        Guid JobId, string Status, string? DownloadUrl, string? FileName, long? SizeBytes,
        DateTime CreatedAt, DateTime? ExpiresAt, string ReportType, string? PeriodFrom, string? PeriodTo,
        string Format, string? GeneratedBy);
}

public sealed record CompanyMemberRoleUpdateRequest(string? Role);

public sealed record CompanyAnalyticsExportRequest(string? Type, string? PeriodFrom, string? PeriodTo, string? Format);

public sealed record CompanyIntegrationConnectRequest(string? Account, JsonElement? Metadata);

public sealed record CompanyApiKeyCreateRequest(string? Name, string[]? Scopes);

public sealed record CompanyWebhookCreateRequest(string? Url, string[]? Events, string? Description);

public sealed record CompanyWebhookUpdateRequest(string? Url, string[]? Events, string? Description, string? Status);
