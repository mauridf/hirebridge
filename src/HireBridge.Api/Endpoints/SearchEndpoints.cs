using HireBridge.Application.Jobs.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class SearchEndpoints
{
    public static IEndpointRouteBuilder MapSearchEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/search").WithTags("Search");

        group.MapGet("/jobs", async (string? q, string? city, string? workModel, string? contractType,
            int? salaryMin, bool? isPcd, int? page, int? pageSize, string? sort,
            ISender sender, CancellationToken ct) =>
        {
            var filters = new PublicJobFilters(q, city, workModel, contractType, salaryMin, isPcd,
                Math.Clamp(page ?? 1, 1, 10_000), Math.Clamp(pageSize ?? 20, 1, 100), sort ?? "recent");
            var result = await sender.Send(new SearchPublicJobsQuery(filters), ct);
            return result.IsSuccess ? Results.Ok(new
            {
                data = result.Value.Items,
                meta = new { page = result.Value.Page, pageSize = result.Value.PageSize, total = result.Value.Total, totalPages = result.Value.TotalPages }
            }) : ToProblem(result.Error);
        });

        return app;
    }

    private static IResult ToProblem(Error error) => Results.Problem(title: error.Code, detail: error.Message,
        statusCode: StatusCodes.Status400BadRequest,
        extensions: new Dictionary<string, object?> { ["code"] = error.Code });
}
