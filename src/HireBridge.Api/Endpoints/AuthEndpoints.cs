using HireBridge.Application.Identity.Commands.EnableMfa;
using HireBridge.Application.Identity.Commands.ForgotPassword;
using HireBridge.Application.Identity.Commands.Login;
using HireBridge.Application.Identity.Commands.Logout;
using HireBridge.Application.Identity.Commands.RefreshToken;
using HireBridge.Application.Identity.Commands.RegisterCandidate;
using HireBridge.Application.Identity.Commands.ResetPassword;
using HireBridge.Application.Identity.Commands.SwitchContext;
using HireBridge.Application.Identity.Commands.VerifyEmail;
using HireBridge.Application.Identity.Commands.VerifyMfa;
using HireBridge.Application.Companies.Commands.AcceptInvitation;
using HireBridge.Application.Companies.Commands.RegisterCompany;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/auth").WithTags("Auth");

        group.MapPost("/register/candidate", async (RegisterCandidateCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess
                ? Results.Created($"/api/v1/me", result.Value)
                : ToProblem(result.Error);
        });

        group.MapPost("/login", async (LoginCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            if (result.IsFailure) return ToProblem(result.Error);

            return result.Value.RequiresMfa
                ? Results.Accepted(value: result.Value)
                : Results.Ok(result.Value);
        });

        group.MapPost("/refresh", async (RefreshTokenCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : ToProblem(result.Error);
        });

        group.MapPost("/logout", async (LogoutCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapPost("/verify-email", async (VerifyEmailCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapPost("/forgot-password", async (ForgotPasswordCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapPost("/reset-password", async (ResetPasswordCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapPost("/mfa/setup", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var userId = Guid.Parse(ctx.User.FindFirst("sub")!.Value);
            var result = await sender.Send(new EnableMfaCommand(userId), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).RequireAuthorization();

        group.MapPost("/mfa/verify", async (VerifyMfaCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : ToProblem(result.Error);
        });

        group.MapPost("/switch-context", async (SwitchContextCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : ToProblem(result.Error);
        }).RequireAuthorization();

        group.MapPost("/register/company", async (RegisterCompanyCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess
                ? Results.Created($"/api/v1/companies/{result.Value.CompanyId}", result.Value)
                : ToProblem(result.Error);
        });

        group.MapPost("/accept-invitation", async (AcceptInvitationCommand cmd, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : ToProblem(result.Error);
        });

        return app;
    }

    private static IResult ToProblem(HireBridge.Domain.Common.Error error)
    {
        var status = error.Code switch
        {
            "VALIDATION_ERROR" or "INVALID_TOKEN" => StatusCodes.Status422UnprocessableEntity,
            "AUTH_INVALID_CREDENTIALS" or "AUTH_TOKEN_EXPIRED" or "AUTH_SESSION_REVOKED" or "AUTH_MFA_INVALID" or "AUTH_ACCOUNT_LOCKED" => StatusCodes.Status401Unauthorized,
            "AUTH_ACCOUNT_DISABLED" => StatusCodes.Status403Forbidden,
            "EMAIL_ALREADY_EXISTS" => StatusCodes.Status409Conflict,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };

        return Results.Problem(
            title: error.Code,
            detail: error.Message,
            statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}
