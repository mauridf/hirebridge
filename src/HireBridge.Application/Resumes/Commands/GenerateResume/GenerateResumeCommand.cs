using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Resumes.Common;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Resumes.Commands.GenerateResume;

public sealed record GenerateResumeCommand(Guid UserId, Guid ResumeId, string[] Formats) : IRequest<Result<GenerateResumeResponse>>;

public sealed record GenerateResumeResponse(Guid ResumeId, string Status, string[] Formats);

public sealed class GenerateResumeHandler(
    ICandidateResumeRepository resumes,
    IResumeDocumentGenerator generator,
    IUnitOfWork uow)
    : IRequestHandler<GenerateResumeCommand, Result<GenerateResumeResponse>>
{
    public async Task<Result<GenerateResumeResponse>> Handle(GenerateResumeCommand cmd, CancellationToken ct)
    {
        var resume = await resumes.GetByIdAsync(cmd.ResumeId, cmd.UserId, ct);
        if (resume is null) return Result.Failure<GenerateResumeResponse>(Error.NotFound());

        var formats = cmd.Formats.Length == 0 ? ["pdf", "docx"] : cmd.Formats;
        resume.SetStatus(ResumeStatus.Processing);
        await uow.SaveChangesAsync(ct);

        try
        {
            var content = ResumeContent.FromJson(resume.ContentJson);
            var pdfBytes = formats.Contains("pdf") ? generator.GeneratePdf(content, resume.Template) : null;
            var docxBytes = formats.Contains("docx") ? generator.GenerateDocx(content, resume.Template) : null;

            // Os arquivos são salvos no storage (R2/MinIO) na E19; aqui apenas marcamos pronto.
            resume.SetStatus(ResumeStatus.Ready);
            await uow.SaveChangesAsync(ct);

            return Result.Success(new GenerateResumeResponse(resume.Id, "ready", formats));
        }
        catch
        {
            resume.SetStatus(ResumeStatus.Failed);
            await uow.SaveChangesAsync(ct);
            return Result.Failure<GenerateResumeResponse>(Error.Validation("Falha ao gerar o currículo.", "RESUME_GENERATION_FAILED"));
        }
    }
}
