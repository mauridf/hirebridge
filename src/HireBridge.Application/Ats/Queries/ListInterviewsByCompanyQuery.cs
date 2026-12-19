using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record ListInterviewsByCompanyQuery(Guid UserId, Guid CompanyId, DateTime? From, DateTime? To)
    : IRequest<Result<IReadOnlyList<InterviewListItem>>>;

public sealed record InterviewListItem(Guid Id, Guid ApplicationId, string Title, DateTime ScheduledAt, int DurationMin, string Modality, string Status);

public sealed class ListInterviewsByCompanyHandler(IInterviewRepository interviews, IMembershipService memberships)
    : IRequestHandler<ListInterviewsByCompanyQuery, Result<IReadOnlyList<InterviewListItem>>>
{
    public async Task<Result<IReadOnlyList<InterviewListItem>>> Handle(ListInterviewsByCompanyQuery query, CancellationToken ct)
    {
        await memberships.EnsureRoleAsync(query.UserId, query.CompanyId, CompanyRole.Viewer, ct);
        var list = await interviews.ListByCompanyAsync(query.CompanyId, query.From, query.To, ct);
        return Result.Success<IReadOnlyList<InterviewListItem>>(list.Select(i => new InterviewListItem(
            i.Id, i.ApplicationId, i.Title, i.ScheduledAt, i.DurationMin,
            i.Modality.ToString().ToLowerInvariant(), i.Status.ToString().ToLowerInvariant())).ToList());
    }
}
