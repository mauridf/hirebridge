using HireBridge.Application.Ai.Abstractions;
using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ai.Queries;

public sealed record GetAiUsageQuery(Guid? CompanyId, Guid? UserId) : IRequest<Result<AiUsageResponse>>;

public sealed record AiUsageResponse(int CreditsUsedToday, int CreditsRemaining, IReadOnlyList<AiUsageByFeature> ByFeature);

public sealed record AiUsageByFeature(string Feature, int Used, int Remaining);

public sealed class GetAiUsageHandler(IQuotaService quota)
    : IRequestHandler<GetAiUsageQuery, Result<AiUsageResponse>>
{
    public async Task<Result<AiUsageResponse>> Handle(GetAiUsageQuery query, CancellationToken ct)
    {
        var byFeature = new List<AiUsageByFeature>();
        var totalRemaining = 0;
        foreach (AiFeature f in Enum.GetValues<AiFeature>())
        {
            var remaining = await quota.GetRemainingAsync(query.CompanyId, query.UserId, f, ct);
            totalRemaining += remaining;
            byFeature.Add(new AiUsageByFeature(f.ToString().ToLowerInvariant(), 0, remaining));
        }
        return Result.Success(new AiUsageResponse(0, totalRemaining, byFeature));
    }
}
