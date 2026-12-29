using System.Globalization;
using System.Text.Json;
using HireBridge.Domain.Billing;
using HireBridge.Domain.Billing.Enums;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Jobs.Enums;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Api.Endpoints;

/// <summary>
/// Endpoints extras de billing: assinatura, uso, cancelamento/reativação, faturas e dados fiscais.
/// </summary>
public static class BillingExtrasEndpoints
{
    public static IEndpointRouteBuilder MapBillingExtrasEndpoints(this IEndpointRouteBuilder app)
    {
        var company = app.MapGroup("/api/v1/companies/{companyId:guid}")
            .WithTags("Billing").RequireAuthorization();

        // 1. Assinatura atual
        company.MapGet("/subscription", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var sub = await GetCurrentSubscriptionAsync(db, companyId, ct);
            if (sub is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Empresa não possui assinatura.");

            var plan = await db.Plans.FirstOrDefaultAsync(p => p.Id == sub.PlanId, ct);
            return Results.Ok(new { data = ToSubscriptionDto(sub, plan) });
        });

        // 2. Uso (vagas ativas, assentos, créditos de IA)
        company.MapGet("/usage", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var sub = await GetCurrentSubscriptionAsync(db, companyId, ct);
            Plan? plan = sub is null ? null : await db.Plans.FirstOrDefaultAsync(p => p.Id == sub.PlanId, ct);
            var limitsJson = plan?.LimitsJson;

            var maxActiveJobs = ReadLimit(limitsJson, "maxActiveJobs");
            var maxSeats = ReadLimit(limitsJson, "maxMembers");
            var maxAiCredits = ReadLimit(limitsJson, "aiCredits");

            var activeJobs = await db.Jobs.CountAsync(
                j => j.CompanyId == companyId && j.Status == JobStatus.Published && j.DeletedAt == null, ct);
            var seats = await db.CompanyMemberships.CountAsync(
                m => m.CompanyId == companyId && m.Status == "active", ct);

            var now = DateTime.UtcNow;
            var monthStart = new DateOnly(now.Year, now.Month, 1);
            var monthEnd = monthStart.AddMonths(1);
            var aiUsed = await db.AiUsageCounters
                .Where(c => c.ScopeType == "company" && c.ScopeId == companyId && c.Period >= monthStart && c.Period < monthEnd)
                .SumAsync(c => (int?)c.Used, ct) ?? 0;

            return Results.Ok(new
            {
                data = new
                {
                    activeJobs = new { used = activeJobs, limit = maxActiveJobs },
                    seats = new { used = seats, limit = maxSeats },
                    aiCredits = new { used = aiUsed, limit = maxAiCredits }
                }
            });
        });

        // 3. Cancelar ao fim do período / reativar
        company.MapPost("/subscription/cancel", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var sub = await GetCurrentSubscriptionAsync(db, companyId, ct);
            if (sub is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Empresa não possui assinatura.");

            sub.CancelAtEnd();
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        company.MapPost("/subscription/reactivate", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var sub = await GetCurrentSubscriptionAsync(db, companyId, ct);
            if (sub is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Empresa não possui assinatura.");

            sub.Reactivate();
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // 4. Faturas da empresa
        company.MapGet("/invoices", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var subscriptionIds = await db.Subscriptions
                .Where(s => s.CompanyId == companyId)
                .Select(s => s.Id)
                .ToListAsync(ct);

            var invoices = subscriptionIds.Count == 0
                ? new List<Invoice>()
                : await db.Invoices
                    .Where(i => subscriptionIds.Contains(i.SubscriptionId))
                    .OrderByDescending(i => i.CreatedAt)
                    .ToListAsync(ct);

            return Results.Ok(new { data = invoices.Select(ToInvoiceDto).ToList() });
        });

        // 5. Dados fiscais
        company.MapGet("/fiscal-data", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: false, ct);
            if (error is not null) return error;

            var fiscal = await db.CompanyFiscalData.FirstOrDefaultAsync(f => f.CompanyId == companyId, ct);
            if (fiscal is not null)
                return Results.Ok(new
                {
                    data = new CompanyFiscalDataDto(fiscal.LegalName, fiscal.Cnpj, fiscal.FinanceEmail, fiscal.MunicipalRegistration ?? "")
                });

            var companyEntity = await db.Companies.FirstOrDefaultAsync(c => c.Id == companyId, ct);
            if (companyEntity is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Empresa não encontrada.");

            return Results.Ok(new
            {
                data = new CompanyFiscalDataDto(companyEntity.LegalName, companyEntity.Cnpj ?? "", companyEntity.Email ?? "", "")
            });
        });

        company.MapPatch("/fiscal-data", async (Guid companyId, CompanyFiscalDataUpdateRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), companyId, requireAdmin: true, ct);
            if (error is not null) return error;

            var legalName = req?.LegalName?.Trim() ?? "";
            var cnpj = req?.Cnpj?.Trim() ?? "";
            var financeEmail = req?.FinanceEmail?.Trim().ToLowerInvariant() ?? "";
            var municipalRegistration = string.IsNullOrWhiteSpace(req?.MunicipalRegistration) ? null : req!.MunicipalRegistration!.Trim();

            if (legalName.Length == 0 || cnpj.Length == 0 || financeEmail.Length == 0)
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                    "legalName, cnpj e financeEmail são obrigatórios.");
            if (!financeEmail.Contains('@') || financeEmail.Contains(' ') || !financeEmail.Contains('.'))
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR", "financeEmail inválido.");

            var fiscal = await db.CompanyFiscalData.FirstOrDefaultAsync(f => f.CompanyId == companyId, ct);
            if (fiscal is null)
            {
                fiscal = CompanyFiscalData.Create(companyId, legalName, cnpj, financeEmail, municipalRegistration);
                await db.CompanyFiscalData.AddAsync(fiscal, ct);
            }
            else
            {
                fiscal.Update(legalName, cnpj, financeEmail, municipalRegistration);
            }

            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // Fatura individual (member check via invoice -> subscription -> company)
        app.MapGet("/api/v1/invoices/{invoiceId:guid}", async (Guid invoiceId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var invoice = await db.Invoices.FirstOrDefaultAsync(i => i.Id == invoiceId, ct);
            if (invoice is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Fatura não encontrada.");

            var sub = await db.Subscriptions.FirstOrDefaultAsync(s => s.Id == invoice.SubscriptionId, ct);
            if (sub?.CompanyId is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Fatura não encontrada.");

            var (_, error) = await AuthorizeAsync(db, GetUserId(ctx), sub.CompanyId.Value, requireAdmin: false, ct);
            if (error is not null) return error;

            return Results.Ok(new { data = ToInvoiceDto(invoice) });
        }).WithTags("Billing").RequireAuthorization();

        return app;
    }

    // =========================================================================
    // Helpers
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

    /// <summary>Assinatura mais recente da empresa, preferindo a que não está cancelada.</summary>
    private static async Task<Subscription?> GetCurrentSubscriptionAsync(HireBridgeDbContext db, Guid companyId, CancellationToken ct)
    {
        var subs = await db.Subscriptions
            .Where(s => s.CompanyId == companyId)
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync(ct);
        return subs.FirstOrDefault(s => s.Status != SubscriptionStatus.Canceled) ?? subs.FirstOrDefault();
    }

    private static string SubscriptionStatusText(SubscriptionStatus status) => status switch
    {
        SubscriptionStatus.Trialing => "trialing",
        SubscriptionStatus.Active => "active",
        SubscriptionStatus.PastDue => "past_due",
        SubscriptionStatus.Canceled => "canceled",
        SubscriptionStatus.Paused => "suspended",
        SubscriptionStatus.Expired => "suspended",
        _ => status.ToString().ToLowerInvariant()
    };

    private static CompanySubscriptionDto ToSubscriptionDto(Subscription sub, Plan? plan)
    {
        var isAnnual = sub.CurrentPeriodStart.HasValue && sub.CurrentPeriodEnd.HasValue
            && (sub.CurrentPeriodEnd.Value - sub.CurrentPeriodStart.Value).TotalDays >= 300;

        var priceCents = isAnnual
            ? plan?.PriceYearCents ?? 0
            : plan?.PriceMonthCents ?? 0;

        DateTime? nextChargeAt = sub.CancelAtPeriodEnd ? null : sub.CurrentPeriodEnd ?? sub.TrialEndsAt;

        CompanyPaymentMethodDto? paymentMethod =
            sub.Status == SubscriptionStatus.Trialing && string.IsNullOrWhiteSpace(sub.ProviderSubscriptionId)
                ? null
                : new CompanyPaymentMethodDto("credit_card", "Visa", "4242");

        return new CompanySubscriptionDto(
            sub.Id,
            sub.CompanyId ?? Guid.Empty,
            plan?.Code ?? "",
            plan?.Name ?? "",
            SubscriptionStatusText(sub.Status),
            isAnnual ? "annual" : "monthly",
            priceCents,
            nextChargeAt,
            sub.TrialEndsAt,
            sub.CurrentPeriodStart,
            sub.CurrentPeriodEnd,
            paymentMethod);
    }

    private static int? ReadLimit(string? limitsJson, string key)
    {
        if (string.IsNullOrWhiteSpace(limitsJson)) return null;
        try
        {
            using var doc = JsonDocument.Parse(limitsJson);
            if (doc.RootElement.ValueKind == JsonValueKind.Object
                && doc.RootElement.TryGetProperty(key, out var el)
                && el.ValueKind == JsonValueKind.Number
                && el.TryGetInt32(out var value))
                return value < 0 ? null : value;
        }
        catch (JsonException)
        {
            // Limites inválidos: tratado como ilimitado/ausente.
        }
        return null;
    }

    private static CompanyInvoiceDto ToInvoiceDto(Invoice invoice)
    {
        var ptBr = CultureInfo.GetCultureInfo("pt-BR");
        var competence = invoice.DueDate.ToDateTime(TimeOnly.MinValue).ToString("MMMM yyyy", ptBr);
        if (competence.Length > 0)
            competence = char.ToUpper(competence[0], ptBr) + competence[1..];

        // Número determinístico derivado do Id (não há coluna de sequência no schema de invoices).
        var hex = invoice.Id.ToString("N");
        var sequence = Convert.ToUInt32(hex[..8], 16) % 10000;

        return new CompanyInvoiceDto(
            invoice.Id,
            $"INV-{invoice.CreatedAt.Year}-{sequence:D4}",
            competence,
            invoice.CreatedAt,
            invoice.DueDate,
            invoice.PaidAt,
            invoice.AmountCents,
            invoice.Status.ToString().ToLowerInvariant(),
            "credit_card",
            invoice.PdfUrl,
            null,
            null,
            null);
    }

    public sealed record CompanyPaymentMethodDto(string Kind, string? Brand, string? Last4);

    public sealed record CompanySubscriptionDto(
        Guid Id, Guid CompanyId, string PlanCode, string PlanName, string Status, string BillingCycle,
        int PriceCents, DateTime? NextChargeAt, DateTime? TrialEndsAt, DateTime? CurrentPeriodStart,
        DateTime? CurrentPeriodEnd, CompanyPaymentMethodDto? PaymentMethod);

    public sealed record CompanyInvoiceDto(
        Guid Id, string Number, string Competence, DateTime IssuedAt, DateOnly DueAt, DateTime? PaidAt,
        int AmountCents, string Status, string PaymentMethod, string? InvoiceUrl, string? ReceiptUrl,
        string? NfeNumber, string? NfeUrl);

    public sealed record CompanyFiscalDataDto(string LegalName, string Cnpj, string FinanceEmail, string MunicipalRegistration);
}

public sealed record CompanyFiscalDataUpdateRequest(
    string? LegalName, string? Cnpj, string? FinanceEmail, string? MunicipalRegistration);
