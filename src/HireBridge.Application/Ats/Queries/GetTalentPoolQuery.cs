using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record GetTalentPoolQuery(Guid UserId, Guid CompanyId, string? Q) : IRequest<Result<IReadOnlyList<TalentPoolItem>>>;

public sealed record TalentPoolItem(
    Guid Id, Guid CandidateId, string CandidateName, string? Headline,
    string[] Tags, string? Notes, DateTime ExpiresAt, DateTime CreatedAt);

public sealed class GetTalentPoolHandler(
    ITalentPoolRepository talentPool,
    ICandidateProfileRepository profiles,
    IMembershipService memberships)
    : IRequestHandler<GetTalentPoolQuery, Result<IReadOnlyList<TalentPoolItem>>>
{
    public async Task<Result<IReadOnlyList<TalentPoolItem>>> Handle(GetTalentPoolQuery query, CancellationToken ct)
    {
        await memberships.EnsureRoleAsync(query.UserId, query.CompanyId, CompanyRole.Viewer, ct);
        var entries = await talentPool.ListByCompanyAsync(query.CompanyId, query.Q, ct);

        var items = new List<TalentPoolItem>();
        foreach (var e in entries)
        {
            var p = await profiles.GetByUserIdAsync(e.CandidateId, ct);
            items.Add(new TalentPoolItem(
                e.Id, e.CandidateId, p?.Headline ?? "Candidato", p?.Headline,
                e.Tags, e.Notes, e.ExpiresAt, e.CreatedAt));
        }
        return Result.Success<IReadOnlyList<TalentPoolItem>>(items);
    }
}
