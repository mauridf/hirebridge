using HireBridge.Application.Companies.Commands.AddAddress;
using HireBridge.Application.Companies.Commands.CreateCompany;
using HireBridge.Application.Companies.Commands.InviteMember;
using HireBridge.Application.Companies.Commands.UpdateCompany;
using HireBridge.Application.Companies.Queries;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Infrastructure.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Api.Endpoints;

public static class CompanyEndpoints
{
    public static IEndpointRouteBuilder MapCompanyEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/companies").WithTags("Companies").RequireAuthorization();

        group.MapGet("", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var result = await sender.Send(new GetCompaniesQuery(userId), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPost("", async (CreateCompanyRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var result = await sender.Send(new CreateCompanyCommand(
                userId, req.LegalName, req.TradeName, req.Slug, req.Cnpj, req.Segment, req.Size,
                req.Description, req.Website, req.Email, req.Phone), ct);
            return result.IsSuccess
                ? Results.Created($"/api/v1/companies/{result.Value.Id}", new { data = result.Value })
                : ToProblem(result.Error);
        });

        group.MapGet("/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var result = await sender.Send(new GetCompanyQuery(userId, id), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPatch("/{id:guid}", async (Guid id, UpdateCompanyRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var result = await sender.Send(new UpdateCompanyCommand(
                userId, id, req.LegalName, req.TradeName, req.Segment, req.Size, req.Description,
                req.Culture, req.FoundedYear, req.Website, req.Email, req.Phone, req.LinkedinUrl, req.InstagramUrl), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        group.MapGet("/{id:guid}/dashboard", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var result = await sender.Send(new GetCompanyDashboardQuery(userId, id), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        group.MapPost("/{id:guid}/addresses", async (Guid id, AddAddressRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            var result = await sender.Send(new AddAddressCommand(
                userId, id, req.Label ?? "Sede", req.Zipcode, req.Street, req.Number, req.Complement,
                req.District, req.City, req.State, req.Country ?? "BR", req.IsPrimary), ct);
            return result.IsSuccess
                ? Results.Created($"/api/v1/companies/{id}/addresses/{result.Value.Id}", new { data = result.Value })
                : ToProblem(result.Error);
        });

        group.MapPost("/{id:guid}/invitations", async (Guid id, InviteMemberRequest req, HttpContext ctx, ISender sender,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var userId = GetUserId(ctx);
            if (req is null || string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Role) ||
                !Enum.TryParse<CompanyRole>(req.Role.Trim(), ignoreCase: true, out var role) ||
                !Enum.IsDefined(role) || int.TryParse(req.Role.Trim(), out _))
            {
                return Results.Problem(title: "VALIDATION_ERROR", detail: "Papel inválido. Use owner, admin, recruiter ou viewer.",
                    statusCode: StatusCodes.Status422UnprocessableEntity,
                    extensions: new Dictionary<string, object?> { ["code"] = "VALIDATION_ERROR" });
            }

            var result = await sender.Send(new InviteMemberCommand(userId, id, req.Email, role), ct);
            if (!result.IsSuccess) return ToProblem(result.Error);

            var invitation = await db.CompanyInvitations.FirstOrDefaultAsync(i => i.Id == result.Value.InvitationId, ct);
            var inviter = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);

            if (invitation is null)
                return Results.Created($"/api/v1/companies/{id}/invitations/{result.Value.InvitationId}", new { data = result.Value });

            var status = invitation.Status == InvitationStatus.Pending && invitation.ExpiresAt < DateTime.UtcNow
                ? "expired"
                : invitation.Status.ToString().ToLowerInvariant();

            return Results.Created($"/api/v1/companies/{id}/invitations/{invitation.Id}", new
            {
                data = new
                {
                    id = invitation.Id,
                    email = invitation.Email,
                    role = invitation.Role.ToString().ToLowerInvariant(),
                    department = (string?)null,
                    invitedByName = inviter?.FullName,
                    invitedByEmail = inviter?.Email,
                    status,
                    expiresAt = invitation.ExpiresAt,
                    createdAt = invitation.CreatedAt,
                    acceptedAt = invitation.AcceptedAt
                }
            });
        });

        return app;
    }

    private static Guid GetUserId(HttpContext ctx)
        => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "VALIDATION_ERROR" or "INVALID_TOKEN" => StatusCodes.Status422UnprocessableEntity,
            "TENANT_FORBIDDEN" or "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "COMPANY_SLUG_TAKEN" or "CNPJ_ALREADY_EXISTS" or "EMAIL_ALREADY_EXISTS" => StatusCodes.Status409Conflict,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

public sealed record CreateCompanyRequest(
    string LegalName, string TradeName, string Slug, string? Cnpj, string? Segment,
    string? Size, string? Description, string? Website, string? Email, string? Phone);

public sealed record UpdateCompanyRequest(
    string LegalName, string TradeName, string? Segment, string? Size, string? Description,
    string? Culture, int? FoundedYear, string? Website, string? Email, string? Phone,
    string? LinkedinUrl, string? InstagramUrl);

public sealed record AddAddressRequest(
    string? Label, string Zipcode, string Street, string? Number, string? Complement,
    string? District, string City, string State, string? Country, bool IsPrimary);

public sealed record InviteMemberRequest(string Email, string Role);
