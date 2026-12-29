using HireBridge.Application.Analytics.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class AnalyticsEndpoints
{
    public static IEndpointRouteBuilder MapAnalyticsEndpoints(this IEndpointRouteBuilder app)
    {
        var company = app.MapGroup("/api/v1/companies/{companyId:guid}/analytics").WithTags("Analytics").RequireAuthorization();

        company.MapGet("/overview", async (Guid companyId, DateOnly? from, DateOnly? to, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetCompanyDashboardQuery(GetUserId(ctx), companyId, from, to), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        company.MapGet("/funnel", async (Guid companyId, DateOnly? from, DateOnly? to, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetFunnelQuery(GetUserId(ctx), companyId, from, to), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        company.MapGet("/sources", async (Guid companyId, DateOnly? from, DateOnly? to, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetSourcesQuery(GetUserId(ctx), companyId, from, to), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        company.MapGet("/time-to-hire", async (Guid companyId, DateOnly? from, DateOnly? to, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetTimeToHireQuery(GetUserId(ctx), companyId, from, to), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        company.MapGet("/jobs", async (Guid companyId, DateOnly? from, DateOnly? to, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetByJobQuery(GetUserId(ctx), companyId, from, to), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        // Cockpit do SuperAdmin
        app.MapGet("/api/v1/admin/cockpit", async (ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetPlatformCockpitQuery(), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Admin").RequireAuthorization("SuperAdmin");

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "TENANT_FORBIDDEN" or "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}
