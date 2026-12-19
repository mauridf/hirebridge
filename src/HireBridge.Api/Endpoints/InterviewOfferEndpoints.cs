using HireBridge.Application.Ats.Commands.AcceptOffer;
using HireBridge.Application.Ats.Commands.CancelInterview;
using HireBridge.Application.Ats.Commands.CancelOffer;
using HireBridge.Application.Ats.Commands.CompleteInterview;
using HireBridge.Application.Ats.Commands.CreateOffer;
using HireBridge.Application.Ats.Commands.DeclineOffer;
using HireBridge.Application.Ats.Commands.RescheduleInterview;
using HireBridge.Application.Ats.Commands.ScheduleInterview;
using HireBridge.Application.Ats.Commands.SendOffer;
using HireBridge.Application.Ats.Commands.SubmitInterviewFeedback;
using HireBridge.Application.Ats.Queries;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class InterviewOfferEndpoints
{
    public static IEndpointRouteBuilder MapInterviewOfferEndpoints(this IEndpointRouteBuilder app)
    {
        // --- Entrevistas (empresa) ---
        var interviews = app.MapGroup("/api/v1/interviews").WithTags("Interviews").RequireAuthorization();

        app.MapPost("/api/v1/applications/{applicationId:guid}/interviews", async (Guid applicationId, ScheduleInterviewRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new ScheduleInterviewCommand(GetUserId(ctx), applicationId, req.Title, req.Kind,
                req.ScheduledAt, req.DurationMin, req.Modality, req.Location, req.MeetingUrl, req.InterviewerIds ?? []);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess
                ? Results.Created($"/api/v1/interviews/{result.Value.Id}", new { data = result.Value })
                : ToProblem(result.Error);
        }).WithTags("Interviews").RequireAuthorization();

        interviews.MapGet("/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetInterviewQuery(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        interviews.MapPatch("/{id:guid}", async (Guid id, RescheduleInterviewRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new RescheduleInterviewCommand(GetUserId(ctx), id, req.ScheduledAt, req.DurationMin, req.MeetingUrl), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        interviews.MapPost("/{id:guid}/cancel", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new CancelInterviewCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        interviews.MapPost("/{id:guid}/complete", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new CompleteInterviewCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        interviews.MapPost("/{id:guid}/feedback", async (Guid id, SubmitFeedbackRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new SubmitInterviewFeedbackCommand(GetUserId(ctx), id, req.ScorecardJson, req.Recommendation, req.Notes), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        app.MapGet("/api/v1/companies/{companyId:guid}/interviews", async (Guid companyId, DateTime? from, DateTime? to, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new ListInterviewsByCompanyQuery(GetUserId(ctx), companyId, from, to), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Interviews").RequireAuthorization();

        app.MapGet("/api/v1/candidates/me/interviews", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetCandidateInterviewsQuery(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Interviews").RequireAuthorization();

        // --- Propostas ---
        app.MapPost("/api/v1/applications/{applicationId:guid}/offers", async (Guid applicationId, CreateOfferRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new CreateOfferCommand(GetUserId(ctx), applicationId, req.Title, req.SalaryCents,
                req.Currency ?? "BRL", req.ContractType, req.BenefitsJson ?? "[]", req.StartDate, req.ExpiresAt);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess
                ? Results.Created($"/api/v1/offers/{result.Value.Id}", new { data = result.Value })
                : ToProblem(result.Error);
        }).WithTags("Offers").RequireAuthorization();

        var offers = app.MapGroup("/api/v1/offers").WithTags("Offers").RequireAuthorization();

        offers.MapGet("/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var isCandidate = !HasCompanyRole(ctx);
            var result = await sender.Send(new GetOfferQuery(GetUserId(ctx), id, isCandidate), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        offers.MapPost("/{id:guid}/send", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new SendOfferCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        offers.MapPost("/{id:guid}/accept", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var ip = ctx.Connection.RemoteIpAddress?.ToString();
            var result = await sender.Send(new AcceptOfferCommand(GetUserId(ctx), id, ip, null), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        offers.MapPost("/{id:guid}/decline", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var ip = ctx.Connection.RemoteIpAddress?.ToString();
            var result = await sender.Send(new DeclineOfferCommand(GetUserId(ctx), id, ip, null), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        offers.MapPost("/{id:guid}/cancel", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new CancelOfferCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        app.MapGet("/api/v1/candidates/me/offers", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetCandidateOffersQuery(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Offers").RequireAuthorization();

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);
    private static bool HasCompanyRole(HttpContext ctx)
        => ctx.User.HasClaim("role", "owner") || ctx.User.HasClaim("role", "admin") || ctx.User.HasClaim("role", "recruiter") || ctx.User.HasClaim("role", "viewer");

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "VALIDATION_ERROR" or "INTERVIEW_CLOSED" or "INTERVIEW_INVALID_TRANSITION" or "OFFER_INVALID_TRANSITION" => StatusCodes.Status422UnprocessableEntity,
            "OFFER_EXPIRED" or "OFFER_ALREADY_RESPONDED" => StatusCodes.Status409Conflict,
            "TENANT_FORBIDDEN" or "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record ScheduleInterviewRequest(string Title, string Kind, DateTime ScheduledAt, int DurationMin, string Modality, string? Location, string? MeetingUrl, List<Guid>? InterviewerIds);
public sealed record RescheduleInterviewRequest(DateTime ScheduledAt, int DurationMin, string? MeetingUrl);
public sealed record SubmitFeedbackRequest(string ScorecardJson, string? Recommendation, string? Notes);
public sealed record CreateOfferRequest(string Title, int SalaryCents, string? Currency, string ContractType, string? BenefitsJson, DateOnly? StartDate, DateTime ExpiresAt);
