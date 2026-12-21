using HireBridge.Application.Matching.Abstractions;
using HireBridge.Application.Matching.Commands.RecalculateMatches;
using HireBridge.Application.Matching.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class MatchingEndpoints
{
    public static IEndpointRouteBuilder MapMatchingEndpoints(this IEndpointRouteBuilder app)
    {
        var search = app.MapGroup("/api/v1/search").WithTags("Search");

        search.MapGet("/jobs", async (string? q, string? city, string? workModel, string? contractType,
            int? salaryMin, bool? isPcd, int? page, int? pageSize, string? sort,
            ISender sender, CancellationToken ct) =>
        {
            var filters = new JobSearchFilters(q, city, workModel, contractType, salaryMin, isPcd,
                page ?? 1, Math.Clamp(pageSize ?? 20, 1, 100), sort ?? "recent");
            var result = await sender.Send(new SearchJobsQuery(filters), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value.Items, meta = new { page = result.Value.Page, pageSize = result.Value.PageSize, total = result.Value.Total } }) : ToProblem(result.Error);
        });

        search.MapGet("/candidates", async (string? q, string[]? skills, string? city, int? minYears, string? availability,
            int? page, int? pageSize, ISender sender, CancellationToken ct) =>
        {
            var filters = new CandidateSearchFilters(q, skills, city, minYears, availability, page ?? 1, Math.Clamp(pageSize ?? 20, 1, 100));
            var result = await sender.Send(new SearchCandidatesQuery(filters), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value.Items, meta = new { page = result.Value.Page, pageSize = result.Value.PageSize } }) : ToProblem(result.Error);
        }).RequireAuthorization();

        var matching = app.MapGroup("/api/v1/matching").WithTags("Matching").RequireAuthorization();

        matching.MapGet("/jobs/{jobId:guid}/matches", async (Guid jobId, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetJobMatchesQuery(GetUserId(ctx), jobId), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        matching.MapGet("/candidates/me/matches", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetCandidateMatchesQuery(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        matching.MapPost("/jobs/{jobId:guid}/recalculate", async (Guid jobId, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new RecalculateMatchesCommand(jobId), ct);
            return result.IsSuccess ? Results.Ok(new { data = new { recalculated = result.Value } }) : ToProblem(result.Error);
        });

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
