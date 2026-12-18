using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Jobs.Enums;
using MediatR;

namespace HireBridge.Application.Jobs.Commands.UpdateJob;

public sealed record UpdateJobCommand(
    Guid UserId,
    Guid JobId,
    string Title,
    string? Area,
    string? Department,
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
    bool IsConfidential,
    string ContactName,
    string ContactEmail,
    string? ContactPhone,
    bool RequireResume,
    bool RequireCoverLetter) : IRequest<Result>;

public sealed class UpdateJobValidator : AbstractValidator<UpdateJobCommand>
{
    public UpdateJobValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(8000);
    }
}

public sealed class UpdateJobHandler(
    IJobRepository jobs,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<UpdateJobCommand, Result>
{
    public async Task<Result> Handle(UpdateJobCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure(Error.NotFound());

        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);

        job.Update(cmd.Title, cmd.Area, cmd.Department, cmd.Seniority, cmd.EducationLevel, cmd.WorkModel,
            cmd.WorkPeriod, cmd.ContractType, cmd.Description, cmd.Responsibilities, cmd.Requirements,
            cmd.NiceToHave, cmd.SalaryMinCents, cmd.SalaryMaxCents, cmd.SalaryVisible, cmd.VacanciesCount,
            cmd.IsPcd, cmd.IsConfidential, cmd.ContactName, cmd.ContactEmail, cmd.ContactPhone,
            cmd.RequireResume, cmd.RequireCoverLetter);

        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
