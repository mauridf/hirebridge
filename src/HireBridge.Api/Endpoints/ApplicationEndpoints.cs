using HireBridge.Application.Ats.Commands.AddNote;
using HireBridge.Application.Ats.Commands.ApplyToJob;
using HireBridge.Application.Ats.Commands.HireApplication;
using HireBridge.Application.Ats.Commands.MoveStage;
using HireBridge.Application.Ats.Commands.RejectApplication;
using HireBridge.Application.Ats.Commands.WithdrawApplication;
using HireBridge.Application.Ats.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class ApplicationEndpoints
{
    public static IEndpointRouteBuilder MapApplicationEndpoints(this IEndpointRouteBuilder app)
    {
        // Candidatura (público autenticado)
        app.MapPost("/api/v1/jobs/{jobId:guid}/applications", async (Guid jobId, ApplyRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new ApplyToJobCommand(GetUserId(ctx), jobId, req.ResumeId, req.CoverLetter,
                req.Answers?.Select(a => new ApplicationAnswerInput(a.QuestionId, a.Answer)).ToList(),
                req.ConsentApplication, req.ConsentTalentPool, req.Source ?? "direct");
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess
                ? Results.Created($"/api/v1/applications/{result.Value.Id}", new { data = result.Value })
                : ToProblem(result.Error);
        }).WithTags("Applications").RequireAuthorization();

        // Minhas candidaturas (candidato)
        app.MapGet("/api/v1/candidates/me/applications", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetCandidateApplicationsQuery(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Applications").RequireAuthorization();

        var group = app.MapGroup("/api/v1/applications").WithTags("Applications").RequireAuthorization();

        group.MapGet("/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var isCandidate = ctx.User.IsInRole("candidate") || !ctx.User.HasClaim("role", "recruiter") && !ctx.User.HasClaim("role", "owner") && !ctx.User.HasClaim("role", "admin");
            var result = await sender.Send(new GetApplicationQuery(GetUserId(ctx), id, isCandidate), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPatch("/{id:guid}/stage", async (Guid id, MoveStageRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new MoveStageCommand(GetUserId(ctx), id, req.StageId, req.Note), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapPost("/{id:guid}/reject", async (Guid id, RejectRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new RejectApplicationCommand(GetUserId(ctx), id, req.Reason, req.ReasonCode), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapPost("/{id:guid}/withdraw", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new WithdrawApplicationCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapPost("/{id:guid}/hire", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new HireApplicationCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapPost("/{id:guid}/notes", async (Guid id, AddNoteRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new AddNoteCommand(GetUserId(ctx), id, req.Body), ct);
            return result.IsSuccess ? Results.Created($"/api/v1/applications/{id}/notes/{result.Value}", new { data = new { id = result.Value } }) : ToProblem(result.Error);
        });

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "VALIDATION_ERROR" or "PROFILE_INCOMPLETE" or "JOB_NOT_ACCEPTING_APPLICATIONS" or "APPLICATION_CLOSED" => StatusCodes.Status422UnprocessableEntity,
            "APPLICATION_DUPLICATE" => StatusCodes.Status409Conflict,
            "TENANT_FORBIDDEN" or "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record ApplyRequest(Guid? ResumeId, string? CoverLetter, List<ApplyAnswerRequest>? Answers, bool ConsentApplication, bool ConsentTalentPool, string? Source);
public sealed record ApplyAnswerRequest(Guid QuestionId, string Answer);
public sealed record MoveStageRequest(Guid StageId, string? Note);
public sealed record RejectRequest(string Reason, string? ReasonCode);
public sealed record AddNoteRequest(string Body);
