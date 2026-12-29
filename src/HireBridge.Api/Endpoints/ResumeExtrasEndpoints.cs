using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using HireBridge.Application.Resumes.Common;
using HireBridge.Domain.Candidates;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Api.Endpoints;

/// <summary>
/// Endpoints extras de currículo: download do documento gerado (PDF/DOCX) e duplicação.
/// </summary>
public static class ResumeExtrasEndpoints
{
    private const string PdfContentType = "application/pdf";
    private const string DocxContentType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    public static IEndpointRouteBuilder MapResumeExtrasEndpoints(this IEndpointRouteBuilder app)
    {
        var resumes = app.MapGroup("/api/v1/resumes").WithTags("Resumes").RequireAuthorization();

        // 1. Download do currículo renderizado (regenerado a partir do ContentJson salvo)
        resumes.MapGet("/{id:guid}/download", async (Guid id, string? format, HttpContext ctx, HireBridgeDbContext db,
            IResumeDocumentGenerator generator, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var resume = await db.CandidateResumes.FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId, ct);
            if (resume is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Currículo não encontrado.");

            var fmt = string.IsNullOrWhiteSpace(format) ? "pdf" : format.Trim().ToLowerInvariant();
            if (fmt is not ("pdf" or "docx"))
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                    "Formato inválido. Use pdf ou docx.");

            try
            {
                var content = ResumeContent.FromJson(resume.ContentJson);
                var bytes = fmt == "pdf"
                    ? generator.GeneratePdf(content, resume.Template)
                    : generator.GenerateDocx(content, resume.Template);

                var fileName = $"curriculo-{Slugify(resume.Name)}.{fmt}";
                return Results.File(bytes, fmt == "pdf" ? PdfContentType : DocxContentType, fileName);
            }
            catch (Exception)
            {
                return Problem(StatusCodes.Status409Conflict, "RESUME_GENERATION_FAILED",
                    "Falha ao gerar o currículo.");
            }
        });

        // 2. Duplicar currículo (novo registro em Draft, mesmo conteúdo/template)
        resumes.MapPost("/{id:guid}/duplicate", async (Guid id, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var resume = await db.CandidateResumes.FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId, ct);
            if (resume is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Currículo não encontrado.");

            var copy = CandidateResume.Create(userId, $"{resume.Name} (cópia)", resume.Template, resume.TargetJobId, resume.ContentJson);
            await db.CandidateResumes.AddAsync(copy, ct);
            await db.SaveChangesAsync(ct);

            return Results.Created($"/api/v1/resumes/{copy.Id}", new { data = new { id = copy.Id } });
        });

        // 3. Download do currículo anexado a uma candidatura (equipe da empresa ou o próprio candidato)
        app.MapGet("/api/v1/applications/{applicationId:guid}/resume", async (Guid applicationId, string? format,
            HttpContext ctx, HireBridgeDbContext db, IResumeDocumentGenerator generator, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var application = await db.Applications.FirstOrDefaultAsync(a => a.Id == applicationId, ct);
            if (application is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Candidatura não encontrada.");

            var isCandidateOwner = application.CandidateId == userId;
            var isCompanyMember = await db.CompanyMemberships.AnyAsync(
                m => m.UserId == userId && m.CompanyId == application.CompanyId && m.Status == "active", ct);
            if (!isCandidateOwner && !isCompanyMember)
                return Problem(StatusCodes.Status403Forbidden, "TENANT_FORBIDDEN", "Sem acesso a esta candidatura.");

            if (!application.ResumeId.HasValue)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Nenhum currículo anexado a esta candidatura.");

            var resume = await db.CandidateResumes.FirstOrDefaultAsync(r => r.Id == application.ResumeId.Value, ct);
            if (resume is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Currículo não encontrado.");

            var fmt = string.IsNullOrWhiteSpace(format) ? "pdf" : format.Trim().ToLowerInvariant();
            if (fmt is not ("pdf" or "docx"))
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                    "Formato inválido. Use pdf ou docx.");

            try
            {
                var content = ResumeContent.FromJson(resume.ContentJson);
                var bytes = fmt == "pdf"
                    ? generator.GeneratePdf(content, resume.Template)
                    : generator.GenerateDocx(content, resume.Template);

                var fileName = $"curriculo-{Slugify(resume.Name)}.{fmt}";
                return Results.File(bytes, fmt == "pdf" ? PdfContentType : DocxContentType, fileName);
            }
            catch (Exception)
            {
                return Problem(StatusCodes.Status409Conflict, "RESUME_GENERATION_FAILED",
                    "Falha ao gerar o currículo.");
            }
        }).WithTags("Resumes").RequireAuthorization();

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static IResult Problem(int status, string code, string detail)
        => Results.Problem(title: code, detail: detail, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = code });

    private static string Slugify(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return "curriculo";
        var normalized = value.Normalize(NormalizationForm.FormD);
        var chars = normalized
            .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
            .ToArray();
        var slug = Regex.Replace(new string(chars).ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
        return string.IsNullOrEmpty(slug) ? "curriculo" : slug;
    }
}
