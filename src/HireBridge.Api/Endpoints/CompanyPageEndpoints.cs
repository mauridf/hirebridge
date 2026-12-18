using HireBridge.Application.Content.Commands.PublishCompanyPage;
using HireBridge.Application.Content.Commands.UnpublishCompanyPage;
using HireBridge.Application.Content.Commands.UpsertCompanyPage;
using HireBridge.Application.Content.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class CompanyPageEndpoints
{
    public static IEndpointRouteBuilder MapCompanyPageEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/companies/{companyId:guid}/page")
            .WithTags("Company Pages").RequireAuthorization();

        group.MapGet("", async (Guid companyId, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetCompanyPageQuery(GetUserId(ctx), companyId), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPut("", async (Guid companyId, UpsertCompanyPageRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new UpsertCompanyPageCommand(GetUserId(ctx), companyId, req.Headline, req.Subheadline,
                req.About, req.Culture, req.BenefitsJson ?? "[]", req.SectionsJson ?? "[]",
                req.ThemeJson ?? "{}", req.SeoJson ?? "{}");
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPost("/publish", async (Guid companyId, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new PublishCompanyPageCommand(GetUserId(ctx), companyId), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPost("/unpublish", async (Guid companyId, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new UnpublishCompanyPageCommand(GetUserId(ctx), companyId), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapGet("/versions", async (Guid companyId, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetCompanyPageVersionsQuery(GetUserId(ctx), companyId), ct);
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
            "TENANT_FORBIDDEN" or "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record UpsertCompanyPageRequest(
    string? Headline, string? Subheadline, string? About, string? Culture,
    string? BenefitsJson, string? SectionsJson, string? ThemeJson, string? SeoJson);
