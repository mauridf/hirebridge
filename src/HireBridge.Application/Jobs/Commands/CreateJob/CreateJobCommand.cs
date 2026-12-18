using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Jobs;
using HireBridge.Domain.Jobs.Enums;
using MediatR;

namespace HireBridge.Application.Jobs.Commands.CreateJob;

public sealed record CreateJobCommand(
    Guid UserId,
    Guid CompanyId,
    string Title,
    string? Area,
    Seniority Seniority,
    EducationLevel EducationLevel,
    WorkModel WorkModel,
    WorkPeriod WorkPeriod,
    ContractType ContractType,
    string Description,
    string? Responsibilities,
    string? Requirements,
    string? NiceToHave,
    int? SalaryMinCents,
    int? SalaryMaxCents,
    bool SalaryVisible,
    int VacanciesCount,
    bool IsPcd,
    string ContactName,
    string ContactEmail,
    string? ContactPhone) : IRequest<Result<CreateJobResponse>>;

public sealed record CreateJobResponse(Guid Id, string Slug, string Status);

public sealed class CreateJobValidator : AbstractValidator<CreateJobCommand>
{
    public CreateJobValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(8000);
        RuleFor(x => x.VacanciesCount).GreaterThan(0);
        RuleFor(x => x.ContactName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.ContactEmail).NotEmpty().EmailAddress();
    }
}

public sealed class CreateJobHandler(
    IJobRepository jobs,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<CreateJobCommand, Result<CreateJobResponse>>
{
    public async Task<Result<CreateJobResponse>> Handle(CreateJobCommand cmd, CancellationToken ct)
    {
        await memberships.EnsureRoleAsync(cmd.UserId, cmd.CompanyId, CompanyRole.Recruiter, ct);

        var job = Job.Create(
            cmd.CompanyId, cmd.UserId, cmd.Title, cmd.Area ?? "", cmd.Seniority, cmd.EducationLevel,
            cmd.WorkModel, cmd.WorkPeriod, cmd.ContractType, cmd.Description, cmd.Responsibilities,
            cmd.Requirements, cmd.NiceToHave, cmd.SalaryMinCents, cmd.SalaryMaxCents, cmd.SalaryVisible,
            cmd.VacanciesCount, cmd.IsPcd, cmd.ContactName, cmd.ContactEmail, cmd.ContactPhone);

        await jobs.AddAsync(job, ct);
        await uow.SaveChangesAsync(ct);

        return Result.Success(new CreateJobResponse(job.Id, job.Slug, job.Status.ToString().ToLowerInvariant()));
    }
}
