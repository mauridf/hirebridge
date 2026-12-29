using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Identity;
using HireBridge.Domain.Identity.Enums;
using HireBridge.Domain.Notify;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Api.Endpoints;

public static class MeEndpoints
{
    public static IEndpointRouteBuilder MapMeEndpoints(this IEndpointRouteBuilder app)
    {
        // --- Perfil / conta ---
        app.MapGet("/api/v1/me", async (HttpContext ctx, IUserRepository users, CancellationToken ct) =>
        {
            var user = await users.GetByIdAsync(GetUserId(ctx), ct);
            if (user is null) return ToProblem(Error.NotFound());

            return Results.Ok(new
            {
                data = new
                {
                    id = user.Id,
                    fullName = user.FullName,
                    email = user.Email,
                    phoneE164 = user.PhoneE164,
                    timezone = user.Timezone,
                    locale = user.Locale,
                    avatarUrl = user.AvatarUrl,
                    isSuperAdmin = user.IsSuperAdmin,
                    emailVerified = user.EmailVerifiedAt.HasValue,
                    mfaEnabled = user.MfaEnabled
                }
            });
        }).WithTags("Me").RequireAuthorization();

        app.MapPatch("/api/v1/me", async (UpdateMeRequest req, HttpContext ctx, IUserRepository users, IUnitOfWork uow, CancellationToken ct) =>
        {
            var user = await users.GetByIdAsync(GetUserId(ctx), ct);
            if (user is null) return ToProblem(Error.NotFound());

            string? phone;
            if (req.PhoneE164 is null) phone = user.PhoneE164;
            else if (string.IsNullOrWhiteSpace(req.PhoneE164)) phone = null;
            else phone = req.PhoneE164.Trim();

            var timezone = string.IsNullOrWhiteSpace(req.Timezone) ? user.Timezone : req.Timezone.Trim();

            user.UpdateProfile(req.FullName ?? user.FullName, phone, user.AvatarUrl, timezone);

            await uow.SaveChangesAsync(ct);
            return Results.NoContent();
        }).WithTags("Me").RequireAuthorization();

        app.MapPatch("/api/v1/me/password", async (ChangePasswordRequest req, HttpContext ctx, IUserRepository users,
            IPasswordHasher hasher, ISessionRepository sessions, IUnitOfWork uow, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var user = await users.GetByIdAsync(userId, ct);
            if (user is null) return ToProblem(Error.NotFound());

            if (string.IsNullOrEmpty(req.CurrentPassword) || !hasher.Verify(req.CurrentPassword, user.PasswordHash))
                return ToProblem(Error.Validation("Senha atual incorreta."));

            if (string.IsNullOrEmpty(req.NewPassword) || req.NewPassword.Length < 10 || req.NewPassword.Length > 128)
                return ToProblem(Error.Validation("A nova senha deve ter entre 10 e 128 caracteres."));

            user.ChangePassword(hasher.Hash(req.NewPassword));

            // Revoga as demais sessões ativas, mantendo a sessão atual.
            var currentSessionRaw = ctx.User.FindFirst("session_id")?.Value;
            if (Guid.TryParse(currentSessionRaw, out var currentSessionId) && currentSessionId != Guid.Empty)
            {
                var active = await sessions.GetActiveByUserIdAsync(userId, ct);
                foreach (var s in active.Where(s => s.Id != currentSessionId))
                    s.Revoke();
            }

            await uow.SaveChangesAsync(ct);
            return Results.NoContent();
        }).WithTags("Me").RequireAuthorization();

        // --- Sessões / MFA / verificação ---
        app.MapGet("/api/v1/auth/sessions", async (HttpContext ctx, ISessionRepository sessions, CancellationToken ct) =>
        {
            var active = await sessions.GetActiveByUserIdAsync(GetUserId(ctx), ct);
            var data = active.Select((s, i) => new
            {
                id = s.Id,
                userAgent = s.UserAgent,
                ip = s.Ip,
                current = i == 0,
                createdAt = s.CreatedAt,
                lastUsedAt = s.LastUsedAt,
                expiresAt = s.ExpiresAt
            }).ToList();

            return Results.Ok(new { data });
        }).WithTags("Auth").RequireAuthorization();

        app.MapDelete("/api/v1/auth/sessions/{id:guid}", async (Guid id, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var session = await db.Sessions.FirstOrDefaultAsync(s => s.Id == id && s.UserId == userId, ct);
            if (session is null) return ToProblem(Error.NotFound());

            if (session.RevokedAt is null)
            {
                session.Revoke();
                await db.SaveChangesAsync(ct);
            }

            return Results.NoContent();
        }).WithTags("Auth").RequireAuthorization();

        app.MapPost("/api/v1/auth/logout-all", async (HttpContext ctx, ISessionRepository sessions, IUnitOfWork uow, CancellationToken ct) =>
        {
            var active = await sessions.GetActiveByUserIdAsync(GetUserId(ctx), ct);
            foreach (var s in active)
                s.Revoke();

            await uow.SaveChangesAsync(ct);
            return Results.NoContent();
        }).WithTags("Auth").RequireAuthorization();

        app.MapPost("/api/v1/auth/resend-verification", async (ResendVerificationRequest req, IUserRepository users,
            IEmailTokenRepository emailTokens, IRefreshTokenService refreshTokens,
            HireBridge.Application.Identity.Abstractions.IEmailSender emailSender, IUnitOfWork uow, CancellationToken ct) =>
        {
            try
            {
                var user = !string.IsNullOrWhiteSpace(req.Email)
                    ? await users.GetByEmailAsync(req.Email, ct)
                    : null;

                if (user is not null && user.EmailVerifiedAt is null && user.Status == UserStatus.PendingVerification)
                {
                    var token = refreshTokens.Create();
                    var hash = refreshTokens.Hash(token);
                    await emailTokens.AddAsync(
                        EmailToken.Create(user.Id, EmailTokenKind.VerifyEmail, hash, DateTime.UtcNow.AddHours(24)), ct);
                    await uow.SaveChangesAsync(ct);

                    try
                    {
                        await emailSender.SendVerificationEmailAsync(user.Email, user.FullName, token, ct);
                    }
                    catch
                    {
                        // Sempre 204: não expor existência da conta nem falha de envio.
                    }
                }
            }
            catch
            {
                // Sempre 204 (anti-enumeração).
            }

            return Results.NoContent();
        }).WithTags("Auth").AllowAnonymous();

        app.MapPost("/api/v1/auth/mfa/disable", async (MfaDisableRequest req, HttpContext ctx, IUserRepository users,
            IPasswordHasher hasher, IUnitOfWork uow, CancellationToken ct) =>
        {
            var user = await users.GetByIdAsync(GetUserId(ctx), ct);
            if (user is null) return ToProblem(Error.NotFound());

            if (string.IsNullOrEmpty(req.Password) || !hasher.Verify(req.Password, user.PasswordHash))
                return ToProblem(Error.Validation("Senha inválida."));

            user.DisableMfa();
            await uow.SaveChangesAsync(ct);
            return Results.NoContent();
        }).WithTags("Auth").RequireAuthorization();

        // --- Preferências de notificação (resumidas) ---
        app.MapGet("/api/v1/me/notification-preferences", async (HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var rows = await db.NotificationPreferences.Where(p => p.UserId == userId).ToListAsync(ct);

            bool? EmailFlag(string type) => rows.FirstOrDefault(r => r.Type == type)?.Email;

            var digestRow = rows.FirstOrDefault(r => r.Type == "digest");
            var digestFrequency = digestRow is null ? "weekly" : digestRow.Digest ? "daily" : "off";

            return Results.Ok(new
            {
                data = new
                {
                    applicationUpdates = EmailFlag("application_updates") ?? true,
                    recommendedJobs = EmailFlag("recommended_jobs") ?? true,
                    interviewReminders = EmailFlag("interview_reminders") ?? true,
                    digestFrequency
                }
            });
        }).WithTags("Me").RequireAuthorization();

        app.MapPut("/api/v1/me/notification-preferences", async (NotificationPreferencesRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var digestFrequency = string.IsNullOrWhiteSpace(req.DigestFrequency)
                ? "weekly"
                : req.DigestFrequency.Trim().ToLowerInvariant();

            if (digestFrequency is not ("daily" or "weekly" or "off"))
                return ToProblem(Error.Validation("digestFrequency deve ser daily, weekly ou off."));

            var userId = GetUserId(ctx);
            var rows = await db.NotificationPreferences.Where(p => p.UserId == userId).ToListAsync(ct);

            void UpsertFlag(string type, bool value)
            {
                var row = rows.FirstOrDefault(r => r.Type == type);
                if (row is null)
                {
                    row = NotificationPreference.Create(userId, type, value, value, false);
                    db.NotificationPreferences.Add(row);
                    rows.Add(row);
                }
                else
                {
                    row.Update(value, value, false);
                }
            }

            UpsertFlag("application_updates", req.ApplicationUpdates);
            UpsertFlag("recommended_jobs", req.RecommendedJobs);
            UpsertFlag("interview_reminders", req.InterviewReminders);

            // Mapeamento da frequência do digest:
            // - "daily"  => linha "digest" com Digest = true
            // - "off"    => linha "digest" com Digest = false
            // - "weekly" => ausência da linha "digest" (default)
            var digestRow = rows.FirstOrDefault(r => r.Type == "digest");
            if (digestFrequency == "weekly")
            {
                if (digestRow is not null)
                {
                    db.NotificationPreferences.Remove(digestRow);
                    rows.Remove(digestRow);
                }
            }
            else if (digestFrequency == "daily")
            {
                if (digestRow is null)
                    db.NotificationPreferences.Add(NotificationPreference.Create(userId, "digest", false, true, true));
                else
                    digestRow.Update(false, true, true);
            }
            else // off
            {
                if (digestRow is null)
                    db.NotificationPreferences.Add(NotificationPreference.Create(userId, "digest", false, false, false));
                else
                    digestRow.Update(false, false, false);
            }

            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        }).WithTags("Me").RequireAuthorization();

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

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

public sealed record UpdateMeRequest(string? FullName, string? PhoneE164, string? Timezone);
public sealed record ChangePasswordRequest(string? CurrentPassword, string? NewPassword);
public sealed record ResendVerificationRequest(string? Email);
public sealed record MfaDisableRequest(string? Password);
public sealed record NotificationPreferencesRequest(
    bool ApplicationUpdates, bool RecommendedJobs, bool InterviewReminders, string? DigestFrequency);
