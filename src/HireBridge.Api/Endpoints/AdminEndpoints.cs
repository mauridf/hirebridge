using HireBridge.Application.Admin.Commands.CompanyStatus;
using HireBridge.Application.Admin.Commands.FeatureFlags;
using HireBridge.Application.Admin.Commands.Lgpd;
using HireBridge.Application.Admin.Commands.Moderation;
using HireBridge.Application.Admin.Commands.UserStatus;
using HireBridge.Application.Admin.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class AdminEndpoints
{
    public static IEndpointRouteBuilder MapAdminEndpoints(this IEndpointRouteBuilder app)
    {
        var admin = app.MapGroup("/api/v1/admin").WithTags("Admin").RequireAuthorization("SuperAdmin");

        // Cockpit (já existe em AnalyticsEndpoints, mas garantimos o grupo)
        // admin.MapGet("/cockpit", ...) — já mapeado na E18

        admin.MapGet("/audit", async (Guid? companyId, Guid? actorUserId, string? entityType, Guid? entityId, int? page, int? pageSize, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetAuditLogsQuery(companyId, actorUserId, entityType, entityId, page ?? 1, Math.Clamp(pageSize ?? 50, 1, 200)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        admin.MapGet("/feature-flags", async (ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new ListFeatureFlagsQuery(), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        admin.MapPatch("/feature-flags/{key}", async (string key, UpdateFeatureFlagRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new UpdateFeatureFlagCommand(GetUserId(ctx), key, req.IsEnabled, req.RolloutPercent, req.AudienceJson ?? "{}"), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        admin.MapGet("/moderation", async (string? status, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new ListModerationQuery(status), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        admin.MapPatch("/moderation/{id}", async (Guid id, ResolveModerationRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new ResolveModerationCommand(GetUserId(ctx), id, req.Resolution, req.Dismiss), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        admin.MapGet("/lgpd/requests", async (string? status, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new ListLgpdRequestsQuery(status), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        admin.MapPatch("/lgpd/requests/{id}", async (Guid id, ProcessLgpdRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new ProcessLgpdRequestCommand(GetUserId(ctx), id, req.Action, req.Notes), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        admin.MapPatch("/companies/{id}/status", async (Guid id, SetStatusRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new SetCompanyStatusCommand(GetUserId(ctx), id, req.Status), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        admin.MapPatch("/users/{id}/status", async (Guid id, SetStatusRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new SetUserStatusCommand(GetUserId(ctx), id, req.Status), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "VALIDATION_ERROR" => StatusCodes.Status422UnprocessableEntity,
            "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record UpdateFeatureFlagRequest(bool IsEnabled, short RolloutPercent, string? AudienceJson);
public sealed record ResolveModerationRequest(string Resolution, bool Dismiss);
public sealed record ProcessLgpdRequest(string Action, string? Notes);
public sealed record SetStatusRequest(string Status);
