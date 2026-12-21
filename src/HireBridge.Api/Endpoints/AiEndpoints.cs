using HireBridge.Application.Ai.Commands.AnalyzeResumeWithAi;
using HireBridge.Application.Ai.Commands.CheckJobBias;
using HireBridge.Application.Ai.Commands.ExplainMatch;
using HireBridge.Application.Ai.Commands.GenerateCoverLetter;
using HireBridge.Application.Ai.Commands.GenerateInterviewKit;
using HireBridge.Application.Ai.Commands.GenerateJobDescription;
using HireBridge.Application.Ai.Commands.GenerateScreeningQuestions;
using HireBridge.Application.Ai.Commands.SummarizeCandidate;
using HireBridge.Application.Ai.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class AiEndpoints
{
    public static IEndpointRouteBuilder MapAiEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/ai").WithTags("AI").RequireAuthorization();

        group.MapPost("/job-description", async (GenerateJobDescriptionRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            if (!TryGetCompanyId(ctx, out var companyId)) return CompanyRequired();
            var cmd = new GenerateJobDescriptionCommand(GetUserId(ctx), companyId, req.Title, req.Area, req.Seniority, req.WorkModel, req.Skills, req.Tone ?? "inclusive", req.Language ?? "pt-BR");
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPost("/screening-questions", async (GenerateScreeningQuestionsRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            if (!TryGetCompanyId(ctx, out var companyId)) return CompanyRequired();
            var cmd = new GenerateScreeningQuestionsCommand(GetUserId(ctx), companyId, req.JobTitle, req.Skills);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPost("/resume-analysis", async (AnalyzeResumeRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new AnalyzeResumeWithAiCommand(GetUserId(ctx), req.ResumeId, req.JobId);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPost("/match-explanation", async (ExplainMatchRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new ExplainMatchCommand(GetUserId(ctx), GetCompanyId(ctx), req.MatchBreakdownJson);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPost("/candidate-summary", async (SummarizeCandidateRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            if (!TryGetCompanyId(ctx, out var companyId)) return CompanyRequired();
            var cmd = new SummarizeCandidateCommand(GetUserId(ctx), companyId, req.CandidateId, req.JobDescription);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPost("/interview-kit", async (GenerateInterviewKitRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            if (!TryGetCompanyId(ctx, out var companyId)) return CompanyRequired();
            var cmd = new GenerateInterviewKitCommand(GetUserId(ctx), companyId, req.JobTitle, req.CandidateSummary);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPost("/cover-letter", async (GenerateCoverLetterRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new GenerateCoverLetterCommand(GetUserId(ctx), req.ResumeSummary, req.JobDescription);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPost("/bias-check", async (CheckBiasRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            if (!TryGetCompanyId(ctx, out var companyId)) return CompanyRequired();
            var cmd = new CheckJobBiasCommand(GetUserId(ctx), companyId, req.JobDescription);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapGet("/usage", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetAiUsageQuery(GetCompanyId(ctx), GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);
    private static Guid? GetCompanyId(HttpContext ctx)
        => TryGetCompanyId(ctx, out var companyId) ? companyId : null;

    private static bool TryGetCompanyId(HttpContext ctx, out Guid companyId)
    {
        var claim = ctx.User.FindFirst("company_id")?.Value;
        return Guid.TryParse(claim, out companyId);
    }

    private static IResult CompanyRequired()
        => ToProblem(Error.Forbidden("FORBIDDEN", "Contexto de empresa ausente no token."));

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "AI_QUOTA_EXCEEDED" => StatusCodes.Status402PaymentRequired,
            "AI_PROVIDER_UNAVAILABLE" => StatusCodes.Status503ServiceUnavailable,
            "AI_BLOCKED" or "VALIDATION_ERROR" => StatusCodes.Status422UnprocessableEntity,
            "FORBIDDEN" or "TENANT_FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record GenerateJobDescriptionRequest(string Title, string? Area, string Seniority, string WorkModel, string[] Skills, string? Tone, string? Language);
public sealed record GenerateScreeningQuestionsRequest(string JobTitle, string[] Skills);
public sealed record AnalyzeResumeRequest(Guid ResumeId, Guid? JobId);
public sealed record ExplainMatchRequest(string MatchBreakdownJson);
public sealed record SummarizeCandidateRequest(Guid CandidateId, string? JobDescription);
public sealed record GenerateInterviewKitRequest(string JobTitle, string? CandidateSummary);
public sealed record GenerateCoverLetterRequest(string ResumeSummary, string JobDescription);
public sealed record CheckBiasRequest(string JobDescription);
