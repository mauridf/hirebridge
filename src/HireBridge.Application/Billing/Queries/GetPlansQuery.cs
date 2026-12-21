using HireBridge.Application.Billing.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Billing.Queries;

public sealed record GetPlansQuery(string? Audience = null) : IRequest<Result<IReadOnlyList<PlanDto>>>;
public sealed record PlanDto(Guid Id, string Code, string Audience, string Name, string? Description, int PriceMonthCents, int PriceYearCents, string Currency, string LimitsJson, string FeaturesJson);

public sealed class GetPlansHandler(IPlanRepository plans)
    : IRequestHandler<GetPlansQuery, Result<IReadOnlyList<PlanDto>>>
{
    public async Task<Result<IReadOnlyList<PlanDto>>> Handle(GetPlansQuery query, CancellationToken ct)
    {
        var list = await plans.ListActiveAsync(query.Audience, ct);
        return Result.Success<IReadOnlyList<PlanDto>>(list.Select(p => new PlanDto(p.Id, p.Code, p.Audience.ToString().ToLowerInvariant(), p.Name, p.Description, p.PriceMonthCents, p.PriceYearCents, p.Currency, p.LimitsJson, p.FeaturesJson)).ToList());
    }
}
