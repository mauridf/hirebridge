using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Jobs.Queries;

public sealed record GetJobQuery(Guid UserId, Guid JobId) : IRequest<Result<JobDetail>>;

public sealed record JobDetail(
    Guid Id, Guid CompanyId, string Title, string Slug, string? Area, string? Department,
    string Seniority, string EducationLevel, string WorkModel, string WorkPeriod, string ContractType,
    string Description, string? Responsibilities, string? Requirements, string? NiceToHave,
    int? SalaryMinCents, int? SalaryMaxCents, string SalaryCurrency, string SalaryPeriod, bool SalaryVisible,
    int VacanciesCount, bool IsPcd, bool IsConfidential, string Status, string Visibility,
    DateTime? PublishedAt, DateTime? ExpiresAt, DateTime? ClosedAt,
    string ContactName, string ContactEmail, string? ContactPhone,
    bool RequireResume, bool RequireCoverLetter, long ViewsCount, long ApplicationsCount,
    IReadOnlyList<JobStageDto>? Stages = null,
    IReadOnlyList<JobScreeningQuestionDto>? ScreeningQuestions = null);

public sealed record JobStageDto(Guid Id, string Name, string Kind, int SortOrder, int? SlaDays);
public sealed record JobScreeningQuestionDto(
    Guid Id, string Question, string Kind, string? Options, bool IsRequired, bool IsKnockout,
    string? ExpectedAnswer, int SortOrder);

public sealed class GetJobHandler(IJobRepository jobs, IMembershipService memberships)
    : IRequestHandler<GetJobQuery, Result<JobDetail>>
{
    public async Task<Result<JobDetail>> Handle(GetJobQuery query, CancellationToken ct)
    {
        var job = await jobs.GetByIdWithDetailsAsync(query.JobId, ct);
        if (job is null) return Result.Failure<JobDetail>(Error.NotFound());

        var m = await memberships.GetActiveAsync(query.UserId, job.CompanyId, ct);
        if (m is null) return Result.Failure<JobDetail>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso à vaga."));

        var stages = job.Stages
            .OrderBy(s => s.SortOrder)
            .Select(s => new JobStageDto(s.Id, s.Name, s.Kind.ToString().ToLowerInvariant(), s.SortOrder, s.SlaDays))
            .ToList();
        var questions = job.ScreeningQuestions
            .OrderBy(q => q.SortOrder)
            .Select(q => new JobScreeningQuestionDto(
                q.Id, q.Question, q.Kind.ToString().ToLowerInvariant(), q.Options, q.IsRequired, q.IsKnockout,
                q.ExpectedAnswer, q.SortOrder))
            .ToList();

        return Result.Success(new JobDetail(
            job.Id, job.CompanyId, job.Title, job.Slug, job.Area, job.Department,
            job.Seniority.ToString().ToLowerInvariant(), job.EducationLevel.ToString().ToLowerInvariant(),
            job.WorkModel.ToString().ToLowerInvariant(), job.WorkPeriod.ToString().ToLowerInvariant(),
            job.ContractType.ToString().ToLowerInvariant(), job.Description, job.Responsibilities,
            job.Requirements, job.NiceToHave, job.SalaryMinCents, job.SalaryMaxCents, job.SalaryCurrency,
            job.SalaryPeriod, job.SalaryVisible, job.VacanciesCount, job.IsPcd, job.IsConfidential,
            job.Status.ToString().ToLowerInvariant(), job.Visibility.ToString().ToLowerInvariant(),
            job.PublishedAt, job.ExpiresAt, job.ClosedAt, job.ContactName, job.ContactEmail, job.ContactPhone,
            job.RequireResume, job.RequireCoverLetter, job.ViewsCount, job.ApplicationsCount,
            stages, questions));
    }
}
