using HireBridge.Application.Common;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Jobs.Queries;

public sealed record GetSkillsQuery(string? Q) : IRequest<Result<IReadOnlyList<SkillDto>>>;
public sealed record SkillDto(Guid Id, string Name, string Slug, string? Category);

public sealed class GetSkillsHandler(ISkillRepository skills)
    : IRequestHandler<GetSkillsQuery, Result<IReadOnlyList<SkillDto>>>
{
    public async Task<Result<IReadOnlyList<SkillDto>>> Handle(GetSkillsQuery query, CancellationToken ct)
    {
        var list = await skills.SearchAsync(query.Q, ct);
        return Result.Success<IReadOnlyList<SkillDto>>(list.Select(s => new SkillDto(s.Id, s.Name, s.Slug, s.Category)).ToList());
    }
}
