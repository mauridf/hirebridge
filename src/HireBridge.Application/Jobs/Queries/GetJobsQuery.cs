using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Jobs.Queries;

public sealed record GetJobsQuery(Guid UserId, Guid CompanyId, string? Status, string? Q, int Page, int PageSize, string Sort)
    : IRequest<Result<PagedResult<JobListItem>>>;

public sealed record JobListItem(
    Guid Id, string Title, string Slug, string? Area, string Seniority, string WorkModel,
    string ContractType, string Status, DateTime? PublishedAt, int VacanciesCount,
    int? SalaryMinCents, int? SalaryMaxCents, bool SalaryVisible, long ApplicationsCount);

public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int Total, int TotalPages);

public sealed class GetJobsHandler(IJobRepository jobs, IMembershipService memberships)
    : IRequestHandler<GetJobsQuery, Result<PagedResult<JobListItem>>>
{
    public async Task<Result<PagedResult<JobListItem>>> Handle(GetJobsQuery query, CancellationToken ct)
    {
        var m = await memberships.GetActiveAsync(query.UserId, query.CompanyId, ct);
        if (m is null) return Result.Failure<PagedResult<JobListItem>>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso à empresa."));

        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);
        var sort = string.IsNullOrWhiteSpace(query.Sort) ? "-PublishedAt" : query.Sort;

        var items = await jobs.ListByCompanyAsync(query.CompanyId, query.Status, query.Q, page, pageSize, sort, ct);
        var total = await jobs.CountByCompanyAsync(query.CompanyId, query.Status, query.Q, ct);

        var dtos = items.Select(j => new JobListItem(
            j.Id, j.Title, j.Slug, j.Area, j.Seniority.ToString().ToLowerInvariant(),
            j.WorkModel.ToString().ToLowerInvariant(), j.ContractType.ToString().ToLowerInvariant(),
            j.Status.ToString().ToLowerInvariant(), j.PublishedAt, j.VacanciesCount,
            j.SalaryMinCents, j.SalaryMaxCents, j.SalaryVisible, j.ApplicationsCount)).ToList();

        return Result.Success(new PagedResult<JobListItem>(dtos, page, pageSize, total, (int)Math.Ceiling(total / (double)pageSize)));
    }
}
