using System.Text.Json;
using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Billing.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Companies.Queries;

public sealed record GetCompanyDashboardQuery(Guid UserId, Guid CompanyId)
    : IRequest<Result<HireBridge.Application.Analytics.Queries.CompanyDashboardResponse>>;

/// <summary>
/// Dashboard da empresa no formato aninhado esperado pelo frontend:
/// { period, jobs, applications, funnel, sources, timeToHireDays, landingPage, aiCredits }.
/// Reutiliza o repositório de analytics (SQL agregado) e ajusta o limite de créditos de IA
/// conforme o plano da assinatura ativa (fallback: 50, valor padrão do repositório).
/// </summary>
public sealed class GetCompanyDashboardHandler(
    IAnalyticsRepository analytics,
    IMembershipService membership,
    ISubscriptionRepository subscriptions,
    IPlanRepository plans)
    : IRequestHandler<GetCompanyDashboardQuery, Result<HireBridge.Application.Analytics.Queries.CompanyDashboardResponse>>
{
    private const int DefaultAiCreditsLimit = 50;

    public async Task<Result<HireBridge.Application.Analytics.Queries.CompanyDashboardResponse>> Handle(
        GetCompanyDashboardQuery query, CancellationToken ct)
    {
        var m = await membership.GetActiveAsync(query.UserId, query.CompanyId, ct);
        if (m is null)
            return Result.Failure<HireBridge.Application.Analytics.Queries.CompanyDashboardResponse>(
                Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso à empresa."));

        var to = DateOnly.FromDateTime(DateTime.UtcNow);
        var from = to.AddDays(-30);

        var data = await analytics.GetCompanyDashboardAsync(query.CompanyId, from, to, ct);

        var planLimit = await ResolveAiCreditsLimitAsync(query.CompanyId, ct);
        if (planLimit.HasValue && planLimit.Value != data.AiCredits.Limit)
            data = data with { AiCredits = data.AiCredits with { Limit = planLimit.Value } };

        return Result.Success(data);
    }

    private async Task<int?> ResolveAiCreditsLimitAsync(Guid companyId, CancellationToken ct)
    {
        var sub = await subscriptions.GetActiveByCompanyAsync(companyId, ct);
        // O repositório pode retornar assinatura de outra empresa (predicado legado); valida o tenant.
        if (sub is null || sub.CompanyId != companyId) return null;

        var plan = await plans.GetByIdAsync(sub.PlanId, ct);
        if (plan is null) return null;

        try
        {
            using var doc = JsonDocument.Parse(plan.LimitsJson);
            if (doc.RootElement.ValueKind == JsonValueKind.Object
                && doc.RootElement.TryGetProperty("aiCredits", out var el)
                && el.ValueKind == JsonValueKind.Number
                && el.TryGetInt32(out var value)
                && value > 0)
                return value;
        }
        catch (JsonException)
        {
            // Limites inválidos: mantém o fallback padrão.
        }

        return DefaultAiCreditsLimit;
    }
}
