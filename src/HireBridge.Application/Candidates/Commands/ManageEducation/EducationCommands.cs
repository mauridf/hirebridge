using FluentValidation;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Commands.ManageEducation;

public sealed record CreateEducationCommand(
    Guid UserId, string Institution, string Degree, string? FieldOfStudy, string Level,
    int? StartYear, int? EndYear, EducationStatus Status, string? Description) : IRequest<Result<Guid>>;

public sealed class CreateEducationValidator : AbstractValidator<CreateEducationCommand>
{
    public CreateEducationValidator()
    {
        RuleFor(x => x.Institution).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Degree).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Level).NotEmpty();
    }
}

public sealed class CreateEducationHandler(ICandidateEducationRepository educations, IUnitOfWork uow)
    : IRequestHandler<CreateEducationCommand, Result<Guid>>
{
    public async Task<Result<Guid>> Handle(CreateEducationCommand cmd, CancellationToken ct)
    {
        var edu = CandidateEducation.Create(cmd.UserId, cmd.Institution, cmd.Degree, cmd.FieldOfStudy,
            cmd.Level, cmd.StartYear, cmd.EndYear, cmd.Status, cmd.Description);
        await educations.AddAsync(edu, ct);
        await uow.SaveChangesAsync(ct);
        return Result.Success(edu.Id);
    }
}

public sealed record UpdateEducationCommand(
    Guid UserId, Guid Id, string Institution, string Degree, string? FieldOfStudy, string Level,
    int? StartYear, int? EndYear, EducationStatus Status, string? Description) : IRequest<Result>;

public sealed class UpdateEducationHandler(ICandidateEducationRepository educations, IUnitOfWork uow)
    : IRequestHandler<UpdateEducationCommand, Result>
{
    public async Task<Result> Handle(UpdateEducationCommand cmd, CancellationToken ct)
    {
        var edu = await educations.GetByIdAsync(cmd.Id, cmd.UserId, ct);
        if (edu is null) return Result.Failure(Error.NotFound());
        edu.Update(cmd.Institution, cmd.Degree, cmd.FieldOfStudy, cmd.Level, cmd.StartYear, cmd.EndYear, cmd.Status, cmd.Description);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

public sealed record DeleteEducationCommand(Guid UserId, Guid Id) : IRequest<Result>;

public sealed class DeleteEducationHandler(ICandidateEducationRepository educations, IUnitOfWork uow)
    : IRequestHandler<DeleteEducationCommand, Result>
{
    public async Task<Result> Handle(DeleteEducationCommand cmd, CancellationToken ct)
    {
        var edu = await educations.GetByIdAsync(cmd.Id, cmd.UserId, ct);
        if (edu is null) return Result.Failure(Error.NotFound());
        educations.Remove(edu);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
