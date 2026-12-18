using FluentValidation;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Commands.ManageExperiences;

public sealed record CreateExperienceCommand(
    Guid UserId, string CompanyName, string Title, string? EmploymentType, string? Location,
    string? WorkModel, DateOnly StartDate, DateOnly? EndDate, bool IsCurrent,
    string? Description, string AchievementsJson, string[] Skills, int SortOrder) : IRequest<Result<Guid>>;

public sealed class CreateExperienceValidator : AbstractValidator<CreateExperienceCommand>
{
    public CreateExperienceValidator()
    {
        RuleFor(x => x.CompanyName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.EndDate).GreaterThanOrEqualTo(x => x.StartDate).When(x => x.EndDate.HasValue);
    }
}

public sealed class CreateExperienceHandler(ICandidateExperienceRepository experiences, IUnitOfWork uow)
    : IRequestHandler<CreateExperienceCommand, Result<Guid>>
{
    public async Task<Result<Guid>> Handle(CreateExperienceCommand cmd, CancellationToken ct)
    {
        var exp = CandidateExperience.Create(cmd.UserId, cmd.CompanyName, cmd.Title, cmd.EmploymentType,
            cmd.Location, cmd.WorkModel, cmd.StartDate, cmd.EndDate, cmd.IsCurrent, cmd.Description,
            cmd.AchievementsJson, cmd.Skills, cmd.SortOrder);
        await experiences.AddAsync(exp, ct);
        await uow.SaveChangesAsync(ct);
        return Result.Success(exp.Id);
    }
}

public sealed record UpdateExperienceCommand(
    Guid UserId, Guid Id, string CompanyName, string Title, string? EmploymentType, string? Location,
    string? WorkModel, DateOnly StartDate, DateOnly? EndDate, bool IsCurrent,
    string? Description, string AchievementsJson, string[] Skills, int SortOrder) : IRequest<Result>;

public sealed class UpdateExperienceHandler(ICandidateExperienceRepository experiences, IUnitOfWork uow)
    : IRequestHandler<UpdateExperienceCommand, Result>
{
    public async Task<Result> Handle(UpdateExperienceCommand cmd, CancellationToken ct)
    {
        var exp = await experiences.GetByIdAsync(cmd.Id, cmd.UserId, ct);
        if (exp is null) return Result.Failure(Error.NotFound());
        exp.Update(cmd.CompanyName, cmd.Title, cmd.EmploymentType, cmd.Location, cmd.WorkModel,
            cmd.StartDate, cmd.EndDate, cmd.IsCurrent, cmd.Description, cmd.AchievementsJson, cmd.Skills, cmd.SortOrder);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

public sealed record DeleteExperienceCommand(Guid UserId, Guid Id) : IRequest<Result>;

public sealed class DeleteExperienceHandler(ICandidateExperienceRepository experiences, IUnitOfWork uow)
    : IRequestHandler<DeleteExperienceCommand, Result>
{
    public async Task<Result> Handle(DeleteExperienceCommand cmd, CancellationToken ct)
    {
        var exp = await experiences.GetByIdAsync(cmd.Id, cmd.UserId, ct);
        if (exp is null) return Result.Failure(Error.NotFound());
        experiences.Remove(exp);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
