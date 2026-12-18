using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Content.Queries;
using HireBridge.Application.Jobs.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class PublicEndpoints
{
    public static IEndpointRouteBuilder MapPublicEndpoints(this IEndpointRouteBuilder app)
    {
        var pub = app.MapGroup("/api/v1/public").WithTags("Public");

        pub.MapGet("/companies/{slug}", async (string slug, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetPublicCompanyPageQuery(slug), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        pub.MapGet("/companies/{slug}/jobs", async (string slug, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new SearchPublicJobsQuery(new PublicJobFilters(null, null, null, null, null, null, 1, 50, "recent")), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value.Items }) : ToProblem(result.Error);
        });

        pub.MapGet("/jobs/{slug}", async (string slug, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetPublicJobQuery(slug), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        pub.MapGet("/jobs/{slug}/similar", async (string slug, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetSimilarJobsQuery(slug), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        pub.MapGet("/cep/{cep}", async (string cep, ICepService cepService, CancellationToken ct) =>
        {
            var result = await cepService.LookupAsync(cep, ct);
            return result is not null ? Results.Ok(new { data = result }) : Results.NotFound();
        });

        pub.MapGet("/locations/autocomplete", async (string? q, ICepService cepService, CancellationToken ct) =>
        {
            // Autocomplete simples de cidades (placeholder; virá do IBGE ou cache)
            return Results.Ok(new { data = Array.Empty<object>() });
        });

        return app;
    }

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            "VALIDATION_ERROR" => StatusCodes.Status422UnprocessableEntity,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}
