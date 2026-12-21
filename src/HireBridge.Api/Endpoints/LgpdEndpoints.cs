using HireBridge.Application.Admin.Commands.Lgpd;
using HireBridge.Application.Lgpd.Abstractions;
using HireBridge.Application.Lgpd.Commands;
using HireBridge.Domain.Admin;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class LgpdEndpoints
{
    public static IEndpointRouteBuilder MapLgpdEndpoints(this IEndpointRouteBuilder app)
    {
        // --- Titular (candidato) ---
        app.MapPost("/api/v1/candidates/me/export", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new RequestDataExportCommand(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Accepted(value: new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("LGPD").RequireAuthorization();

        app.MapGet("/api/v1/candidates/me/export", async (HttpContext ctx, IDataExportService export, CancellationToken ct) =>
        {
            var result = await export.ExportAsync(GetUserId(ctx), ct);
            return Results.File(result.JsonBytes, "application/json", result.FileName.Replace(".zip", ".json"));
        }).WithTags("LGPD").RequireAuthorization();

        app.MapDelete("/api/v1/candidates/me", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new RequestAccountDeletionCommand(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Accepted(value: new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("LGPD").RequireAuthorization();

        // --- Consentimentos ---
        app.MapGet("/api/v1/me/consents", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetConsentsQuery(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("LGPD").RequireAuthorization();

        app.MapPost("/api/v1/me/consents", async (GrantConsentRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GrantConsentCommand(GetUserId(ctx), req.Type, req.Granted, req.Version ?? "1.0"), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        }).WithTags("LGPD").RequireAuthorization();

        // --- SuperAdmin (já em AdminEndpoints: /admin/lgpd/requests) ---
        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            "LGPD_REQUEST_PENDING" => StatusCodes.Status409Conflict,
            "FORBIDDEN" => StatusCodes.Status403Forbidden,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record GrantConsentRequest(string Type, bool Granted, string? Version);
