using HireBridge.Application.Resumes.Commands.AnalyzeAts;
using HireBridge.Application.Resumes.Commands.CreateResume;
using HireBridge.Application.Resumes.Commands.DeleteResume;
using HireBridge.Application.Resumes.Commands.GenerateResume;
using HireBridge.Application.Resumes.Commands.TailorResume;
using HireBridge.Application.Resumes.Commands.UpdateResume;
using HireBridge.Application.Resumes.Common;
using HireBridge.Application.Resumes.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class ResumeEndpoints
{
    public static IEndpointRouteBuilder MapResumeEndpoints(this IEndpointRouteBuilder app)
    {
        // Templates (público)
        app.MapGet("/api/v1/resumes/templates", () =>
            Results.Ok(new { data = ResumeTemplates.All }))
            .WithTags("Resumes");

        var me = app.MapGroup("/api/v1/candidates/me/resumes").WithTags("Resumes").RequireAuthorization();

        me.MapGet("", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetResumesQuery(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        me.MapPost("", async (CreateResumeRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new CreateResumeCommand(GetUserId(ctx), req.Name, req.Template, req.TargetJobId, req.ContentJson);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess
                ? Results.Created($"/api/v1/resumes/{result.Value.Id}", new { data = result.Value })
                : ToProblem(result.Error);
        });

        var resumes = app.MapGroup("/api/v1/resumes").WithTags("Resumes").RequireAuthorization();

        resumes.MapGet("/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetResumeQuery(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        resumes.MapPut("/{id:guid}", async (Guid id, UpdateResumeRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new UpdateResumeCommand(GetUserId(ctx), id, req.Name, req.Template, req.TargetJobId, req.ContentJson);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        resumes.MapDelete("/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new DeleteResumeCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        resumes.MapPost("/{id:guid}/generate", async (Guid id, GenerateResumeRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GenerateResumeCommand(GetUserId(ctx), id, req.Formats ?? ["pdf", "docx"]), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        resumes.MapPost("/{id:guid}/ats-analysis", async (Guid id, AnalyzeAtsRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new AnalyzeAtsCommand(GetUserId(ctx), id, req.JobId), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        resumes.MapPost("/{id:guid}/tailor", async (Guid id, TailorResumeRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new TailorResumeCommand(GetUserId(ctx), id, req.JobId), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "VALIDATION_ERROR" => StatusCodes.Status422UnprocessableEntity,
            "RESUME_NOT_READY" or "RESUME_GENERATION_FAILED" => StatusCodes.Status409Conflict,
            "TENANT_FORBIDDEN" or "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record CreateResumeRequest(string Name, string Template, Guid? TargetJobId, string? ContentJson);
public sealed record UpdateResumeRequest(string Name, string Template, Guid? TargetJobId, string ContentJson);
public sealed record GenerateResumeRequest(string[]? Formats);
public sealed record AnalyzeAtsRequest(Guid? JobId);
public sealed record TailorResumeRequest(Guid JobId);
