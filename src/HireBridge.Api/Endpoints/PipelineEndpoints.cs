using HireBridge.Application.Ats.Commands.BulkMoveStage;
using HireBridge.Application.Ats.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class PipelineEndpoints
{
    public static IEndpointRouteBuilder MapPipelineEndpoints(this IEndpointRouteBuilder app)
    {
        // Pipeline (kanban) por vaga
        app.MapGet("/api/v1/jobs/{jobId:guid}/pipeline", async (Guid jobId, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetJobPipelineQuery(GetUserId(ctx), jobId), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Pipeline").RequireAuthorization();

        // Stats por vaga
        app.MapGet("/api/v1/jobs/{jobId:guid}/stats", async (Guid jobId, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetJobStatsQuery(GetUserId(ctx), jobId), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Pipeline").RequireAuthorization();

        // Lista de candidaturas por vaga (com filtros)
        app.MapGet("/api/v1/jobs/{jobId:guid}/applications", async (Guid jobId, string? status, Guid? stageId, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new ListApplicationsQuery(GetUserId(ctx), jobId, status, stageId), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Pipeline").RequireAuthorization();

        // Movimentação em massa
        app.MapPost("/api/v1/jobs/{jobId:guid}/applications/bulk-move", async (Guid jobId, BulkMoveRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new BulkMoveStageCommand(GetUserId(ctx), jobId, req.ApplicationIds, req.StageId, req.Note), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Pipeline").RequireAuthorization();

        // Export CSV
        app.MapGet("/api/v1/jobs/{jobId:guid}/applications/export", async (Guid jobId, string? status, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new ExportApplicationsCsvQuery(GetUserId(ctx), jobId, status), ct);
            if (result.IsFailure) return ToProblem(result.Error);
            return Results.File(result.Value.Content, result.Value.ContentType, result.Value.FileName);
        }).WithTags("Pipeline").RequireAuthorization();

        // Banco de talentos da empresa
        app.MapGet("/api/v1/companies/{companyId:guid}/talent-pool", async (Guid companyId, string? q, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetTalentPoolQuery(GetUserId(ctx), companyId, q), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Pipeline").RequireAuthorization();

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "VALIDATION_ERROR" => StatusCodes.Status422UnprocessableEntity,
            "TENANT_FORBIDDEN" or "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record BulkMoveRequest(List<Guid> ApplicationIds, Guid StageId, string? Note);
