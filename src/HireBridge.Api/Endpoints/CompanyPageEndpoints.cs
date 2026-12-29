using HireBridge.Application.Content.Commands.PublishCompanyPage;
using HireBridge.Application.Content.Commands.UnpublishCompanyPage;
using HireBridge.Application.Content.Commands.UpsertCompanyPage;
using HireBridge.Application.Content.Queries;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Infrastructure.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;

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

        // Domínio próprio da landing page (owner/admin).
        group.MapPost("/domain", async (Guid companyId, CompanyPageDomainRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (membership, error) = await AuthorizeAdminAsync(db, GetUserId(ctx), companyId, ct);
            if (error is not null) return error;

            var domain = req?.Domain?.Trim().TrimEnd('.').ToLowerInvariant() ?? "";
            if (!IsValidHostname(domain))
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR",
                    "Domínio inválido. Informe apenas o hostname, ex.: vagas.suaempresa.com.br.");

            var page = await db.CompanyPages.FirstOrDefaultAsync(p => p.CompanyId == companyId, ct);
            if (page is null) return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Página não encontrada.");

            var taken = await db.CompanyPages.AnyAsync(p => p.CustomDomain == domain && p.CompanyId != companyId, ct);
            if (taken) return Problem(StatusCodes.Status409Conflict, "DOMAIN_IN_USE", "Domínio já utilizado por outra página.");

            page.SetCustomDomain(domain);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        group.MapDelete("/domain", async (Guid companyId, HttpContext ctx, HireBridgeDbContext db, CancellationToken ct) =>
        {
            var (membership, error) = await AuthorizeAdminAsync(db, GetUserId(ctx), companyId, ct);
            if (error is not null) return error;

            var page = await db.CompanyPages.FirstOrDefaultAsync(p => p.CompanyId == companyId, ct);
            if (page is null) return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Página não encontrada.");

            page.SetCustomDomain(null);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static async Task<(HireBridge.Domain.Companies.CompanyMembership? Membership, IResult? Error)> AuthorizeAdminAsync(
        HireBridgeDbContext db, Guid userId, Guid companyId, CancellationToken ct)
    {
        var membership = await db.CompanyMemberships
            .FirstOrDefaultAsync(m => m.UserId == userId && m.CompanyId == companyId && m.Status == "active", ct);
        if (membership is null)
            return (null, Problem(StatusCodes.Status403Forbidden, "TENANT_FORBIDDEN", "Sem acesso à empresa."));
        if (membership.Role is not (CompanyRole.Owner or CompanyRole.Admin))
            return (null, Problem(StatusCodes.Status403Forbidden, "FORBIDDEN", "Ação restrita a proprietários e administradores."));
        return (membership, null);
    }

    private static bool IsValidHostname(string domain)
    {
        if (string.IsNullOrWhiteSpace(domain) || domain.Length > 253) return false;
        var labels = domain.Split('.');
        if (labels.Length < 2) return false;
        foreach (var label in labels)
        {
            if (label.Length is < 1 or > 63) return false;
            if (label[0] == '-' || label[^1] == '-') return false;
            if (!label.All(c => char.IsAsciiLetterOrDigit(c) || c == '-')) return false;
        }
        var tld = labels[^1];
        return tld.Length >= 2 && tld.All(char.IsAsciiLetter);
    }

    private static IResult Problem(int status, string code, string detail)
        => Results.Problem(title: code, detail: detail, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = code });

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

public sealed record CompanyPageDomainRequest(string? Domain);
