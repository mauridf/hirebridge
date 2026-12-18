using FluentValidation;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Application.Resumes.Common;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Resumes.Commands.CreateResume;

public sealed record CreateResumeCommand(
    Guid UserId,
    string Name,
    string Template,
    Guid? TargetJobId,
    string? ContentJson) : IRequest<Result<CreateResumeResponse>>;

public sealed record CreateResumeResponse(Guid Id, string Name, string Template, string Status);

public sealed class CreateResumeValidator : AbstractValidator<CreateResumeCommand>
{
    public CreateResumeValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Template).Must(ResumeTemplates.IsValid).WithMessage("Template inválido.");
    }
}

public sealed class CreateResumeHandler(
    ICandidateResumeRepository resumes,
    IResumeBuilder builder,
    IUserRepository users,
    IUnitOfWork uow)
    : IRequestHandler<CreateResumeCommand, Result<CreateResumeResponse>>
{
    public async Task<Result<CreateResumeResponse>> Handle(CreateResumeCommand cmd, CancellationToken ct)
    {
        var user = await users.GetByIdAsync(cmd.UserId, ct);
        if (user is null) return Result.Failure<CreateResumeResponse>(Error.NotFound());

        var template = ResumeTemplates.Normalize(cmd.Template);
        string contentJson;

        if (!string.IsNullOrWhiteSpace(cmd.ContentJson))
        {
            contentJson = cmd.ContentJson;
        }
        else
        {
            var content = await builder.BuildFromProfileAsync(cmd.UserId, user.FullName, user.Email, ct);
            contentJson = content.ToJson();
        }

        var resume = CandidateResume.Create(cmd.UserId, cmd.Name, template, cmd.TargetJobId, contentJson);
        await resumes.AddAsync(resume, ct);
        await uow.SaveChangesAsync(ct);

        return Result.Success(new CreateResumeResponse(resume.Id, resume.Name, resume.Template, "draft"));
    }
}
