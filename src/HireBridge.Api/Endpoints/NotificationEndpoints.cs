using HireBridge.Application.Notify.Commands.MarkRead;
using HireBridge.Application.Notify.Commands.UpdatePreferences;
using HireBridge.Application.Notify.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class NotificationEndpoints
{
    public static IEndpointRouteBuilder MapNotificationEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/notifications").WithTags("Notifications").RequireAuthorization();

        group.MapGet("", async (int? page, int? pageSize, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetNotificationsQuery(GetUserId(ctx), page ?? 1, Math.Clamp(pageSize ?? 20, 1, 100)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value.Items, meta = new { unread = result.Value.UnreadCount, page = result.Value.Page, pageSize = result.Value.PageSize } }) : ToProblem(result.Error);
        });

        group.MapGet("/unread-count", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetNotificationsQuery(GetUserId(ctx), 1, 1), ct);
            return result.IsSuccess ? Results.Ok(new { data = new { unread = result.Value.UnreadCount } }) : ToProblem(result.Error);
        });

        group.MapPatch("/{id:guid}/read", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new MarkNotificationReadCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapPost("/read-all", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new MarkAllNotificationsReadCommand(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapGet("/preferences", async (HttpContext ctx, HireBridge.Application.Notify.Abstractions.INotificationPreferenceRepository preferences, CancellationToken ct) =>
        {
            var rows = await preferences.ListByUserAsync(GetUserId(ctx), ct);
            var data = rows.Select(p => new { type = p.Type, inApp = p.InApp, email = p.Email, digest = p.Digest }).ToList();
            return Results.Ok(new { data });
        });

        group.MapPut("/preferences", async (UpdateNotificationPreferencesRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var inputs = req.Preferences.Select(p => new PreferenceInput(p.Type, p.InApp, p.Email, p.Digest)).ToList();
            var result = await sender.Send(new UpdateNotificationPreferencesCommand(GetUserId(ctx), inputs), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            "FORBIDDEN" => StatusCodes.Status403Forbidden,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record UpdateNotificationPreferencesRequest(List<NotificationPreferenceInput> Preferences);
public sealed record NotificationPreferenceInput(string Type, bool InApp, bool Email, bool Digest);
