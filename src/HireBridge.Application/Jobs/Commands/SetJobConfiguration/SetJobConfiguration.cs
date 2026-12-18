using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Jobs.Enums;
using MediatR;

namespace HireBridge.Application.Jobs.Commands.SetJobConfiguration;

// --- Localização ---
public sealed record SetJobLocationCommand(
    Guid UserId, Guid JobId, string? Zipcode, string? Street, string? Number, string? Complement,
    string? District, string? City, string? State, string Country, bool IsRemoteAnywhere,
    decimal? Latitude, decimal? Longitude) : IRequest<Result>;

public sealed class SetJobLocationHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<SetJobLocationCommand, Result>
{
    public async Task<Result> Handle(SetJobLocationCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);

        job.SetLocation(cmd.Zipcode ?? "", cmd.Street ?? "", cmd.Number, cmd.Complement, cmd.District,
            cmd.City ?? "", cmd.State ?? "", cmd.Country, cmd.IsRemoteAnywhere, cmd.Latitude, cmd.Longitude);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

// --- Skills ---
public sealed record JobSkillInput(Guid SkillId, bool IsRequired, decimal Weight, decimal? MinYears, string? Level);
public sealed record SetJobSkillsCommand(Guid UserId, Guid JobId, List<JobSkillInput> Skills) : IRequest<Result>;

public sealed class SetJobSkillsHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<SetJobSkillsCommand, Result>
{
    public async Task<Result> Handle(SetJobSkillsCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);

        job.SetSkills(cmd.Skills.Select(s => (s.SkillId, s.IsRequired, s.Weight, s.MinYears, s.Level)));
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

// --- Benefícios ---
public sealed record JobBenefitInput(string Name, string? Description, int? ValueCents, int SortOrder);
public sealed record SetJobBenefitsCommand(Guid UserId, Guid JobId, List<JobBenefitInput> Benefits) : IRequest<Result>;

public sealed class SetJobBenefitsHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<SetJobBenefitsCommand, Result>
{
    public async Task<Result> Handle(SetJobBenefitsCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);

        job.SetBenefits(cmd.Benefits.Select(b => (b.Name, b.Description, b.ValueCents, b.SortOrder)));
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

// --- Etapas ---
public sealed record JobStageInput(string Name, StageKind Kind, int SortOrder, int? SlaDays);
public sealed record SetJobStagesCommand(Guid UserId, Guid JobId, List<JobStageInput> Stages) : IRequest<Result>;

public sealed class SetJobStagesValidator : AbstractValidator<SetJobStagesCommand>
{
    public SetJobStagesValidator()
    {
        RuleFor(x => x.Stages).NotEmpty().WithMessage("A vaga precisa de pelo menos uma etapa.");
        RuleFor(x => x.Stages).Must(s => s.Select(x => x.SortOrder).Distinct().Count() == s.Count)
            .WithMessage("A ordem das etapas deve ser única.");
    }
}

public sealed class SetJobStagesHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<SetJobStagesCommand, Result>
{
    public async Task<Result> Handle(SetJobStagesCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);

        job.SetStages(cmd.Stages.Select(s => (s.Name, s.Kind, s.SortOrder, s.SlaDays)));
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

// --- Perguntas de triagem ---
public sealed record AddScreeningQuestionCommand(
    Guid UserId, Guid JobId, string Question, ScreeningQuestionKind Kind, string? Options,
    bool IsRequired, bool IsKnockout, string? ExpectedAnswer, int SortOrder) : IRequest<Result<Guid>>;

public sealed class AddScreeningQuestionHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<AddScreeningQuestionCommand, Result<Guid>>
{
    public async Task<Result<Guid>> Handle(AddScreeningQuestionCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure<Guid>(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);

        var q = job.AddScreeningQuestion(cmd.Question, cmd.Kind, cmd.Options, cmd.IsRequired, cmd.IsKnockout, cmd.ExpectedAnswer, cmd.SortOrder);
        await uow.SaveChangesAsync(ct);
        return Result.Success(q.Id);
    }
}

public sealed record RemoveScreeningQuestionCommand(Guid UserId, Guid JobId, Guid QuestionId) : IRequest<Result>;

public sealed class RemoveScreeningQuestionHandler(IJobRepository jobs, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<RemoveScreeningQuestionCommand, Result>
{
    public async Task<Result> Handle(RemoveScreeningQuestionCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);

        job.RemoveScreeningQuestion(cmd.QuestionId);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
