using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Jobs.Commands.JobLifecycle;

public sealed record PublishJobCommand(Guid UserId, Guid JobId) : IRequest<Result<JobPublishedResponse>>;
public sealed record JobPublishedResponse(Guid Id, string Status, DateTime? PublishedAt, string PublicUrl);

public sealed class PublishJobHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow, IAnalyticsEventService analytics)
    : IRequestHandler<PublishJobCommand, Result<JobPublishedResponse>>
{
    public async Task<Result<JobPublishedResponse>> Handle(PublishJobCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure<JobPublishedResponse>(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);

        var publish = job.Publish(DateTime.UtcNow);
        if (publish.IsFailure) return Result.Failure<JobPublishedResponse>(publish.Error);

        await uow.SaveChangesAsync(ct);

        await analytics.TrackAsync(job.CompanyId, cmd.UserId, "job.published", "job", job.Id,
            new { job.Title, job.WorkModel, job.ContractType }, ct);

        var publicUrl = $"https://hirebridge.com.br/vagas/{job.Slug}";
        return Result.Success(new JobPublishedResponse(job.Id, "published", job.PublishedAt, publicUrl));
    }
}

public sealed record PauseJobCommand(Guid UserId, Guid JobId) : IRequest<Result>;
public sealed class PauseJobHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<PauseJobCommand, Result>
{
    public async Task<Result> Handle(PauseJobCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);
        var r = job.Pause();
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

public sealed record ResumeJobCommand(Guid UserId, Guid JobId) : IRequest<Result>;
public sealed class ResumeJobHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<ResumeJobCommand, Result>
{
    public async Task<Result> Handle(ResumeJobCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);
        var r = job.Resume();
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

public sealed record CloseJobCommand(Guid UserId, Guid JobId) : IRequest<Result>;
public sealed class CloseJobHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<CloseJobCommand, Result>
{
    public async Task<Result> Handle(CloseJobCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);
        var r = job.Close();
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

public sealed record ArchiveJobCommand(Guid UserId, Guid JobId) : IRequest<Result>;
public sealed class ArchiveJobHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<ArchiveJobCommand, Result>
{
    public async Task<Result> Handle(ArchiveJobCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Admin, ct);
        var r = job.Archive();
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

public sealed record DuplicateJobCommand(Guid UserId, Guid JobId) : IRequest<Result<DuplicateJobResponse>>;
public sealed record DuplicateJobResponse(Guid Id, string Slug);

public sealed class DuplicateJobHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<DuplicateJobCommand, Result<DuplicateJobResponse>>
{
    public async Task<Result<DuplicateJobResponse>> Handle(DuplicateJobCommand cmd, CancellationToken ct)
    {
        var original = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (original is null) return Result.Failure<DuplicateJobResponse>(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, original.CompanyId, CompanyRole.Recruiter, ct);

        var copy = HireBridge.Domain.Jobs.Job.Create(
            original.CompanyId, cmd.UserId, $"{original.Title} (cópia)", original.Area ?? "",
            original.Seniority, original.EducationLevel, original.WorkModel, original.WorkPeriod,
            original.ContractType, original.Description, original.Responsibilities, original.Requirements,
            original.NiceToHave, original.SalaryMinCents, original.SalaryMaxCents, original.SalaryVisible,
            original.VacanciesCount, original.IsPcd, original.ContactName, original.ContactEmail, original.ContactPhone);

        copy.SetSkills(original.Skills.Select(s => (s.SkillId, s.IsRequired, s.Weight, s.MinYears, s.Level)));
        copy.SetBenefits(original.Benefits.Select(b => (b.Name, b.Description, b.ValueCents, b.SortOrder)));
        copy.SetStages(original.Stages.Select(s => (s.Name, s.Kind, s.SortOrder, s.SlaDays)));

        await jobs.AddAsync(copy, ct);
        await uow.SaveChangesAsync(ct);

        return Result.Success(new DuplicateJobResponse(copy.Id, copy.Slug));
    }
}
