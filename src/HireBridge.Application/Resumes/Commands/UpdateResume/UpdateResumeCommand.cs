using FluentValidation;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Resumes.Common;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Resumes.Commands.UpdateResume;

public sealed record UpdateResumeCommand(
    Guid UserId, Guid ResumeId, string Name, string Template, Guid? TargetJobId, string ContentJson)
    : IRequest<Result>;

public sealed class UpdateResumeValidator : AbstractValidator<UpdateResumeCommand>
{
    public UpdateResumeValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Template).Must(ResumeTemplates.IsValid).WithMessage("Template inválido.");
    }
}

public sealed class UpdateResumeHandler(ICandidateResumeRepository resumes, IUnitOfWork uow)
    : IRequestHandler<UpdateResumeCommand, Result>
{
    public async Task<Result> Handle(UpdateResumeCommand cmd, CancellationToken ct)
    {
        var resume = await resumes.GetByIdAsync(cmd.ResumeId, cmd.UserId, ct);
        if (resume is null) return Result.Failure(Error.NotFound());
        resume.UpdateContent(cmd.Name, ResumeTemplates.Normalize(cmd.Template), cmd.TargetJobId, cmd.ContentJson);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
