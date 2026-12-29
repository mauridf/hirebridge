using HireBridge.Application.Billing.Commands.CreateCheckout;
using HireBridge.Application.Billing.Commands.ProcessAsaasWebhook;
using HireBridge.Application.Billing.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class BillingEndpoints
{
    public static IEndpointRouteBuilder MapBillingEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/plans", async (string? audience, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetPlansQuery(audience), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Billing");

        app.MapPost("/api/v1/companies/{companyId:guid}/subscription/checkout", async (Guid companyId, CheckoutRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new CreateCheckoutCommand(GetUserId(ctx), companyId, req.PlanCode, req.BillingCycle, req.PaymentMethod);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Billing").RequireAuthorization();

        app.MapPost("/api/v1/billing/webhooks/asaas", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            using var reader = new StreamReader(ctx.Request.Body);
            var payload = await reader.ReadToEndAsync(ct);

            // Valida o JSON antes de persistir (coluna jsonb): payload inválido
            // deve retornar 400, não 500.
            try
            {
                using var _ = System.Text.Json.JsonDocument.Parse(payload);
            }
            catch (System.Text.Json.JsonException)
            {
                return Results.Problem(title: "BAD_REQUEST", detail: "Payload JSON inválido.",
                    statusCode: StatusCodes.Status400BadRequest,
                    extensions: new Dictionary<string, object?> { ["code"] = "BAD_REQUEST" });
            }

            var eventId = ctx.Request.Headers["asaas-event-id"].FirstOrDefault() ?? Guid.NewGuid().ToString();
            var eventType = ctx.Request.Headers["asaas-event-type"].FirstOrDefault() ?? "UNKNOWN";
            var result = await sender.Send(new ProcessAsaasWebhookCommand(eventId, eventType, payload), ct);
            return result.IsSuccess ? Results.Ok() : ToProblem(result.Error);
        }).WithTags("Billing");

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "SUBSCRIPTION_EXISTS" => StatusCodes.Status409Conflict,
            "TENANT_FORBIDDEN" or "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record CheckoutRequest(string PlanCode, string BillingCycle, string PaymentMethod);
