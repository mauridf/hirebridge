using System.Security.Cryptography;
using System.Text.RegularExpressions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Content.Queries;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Application.Jobs.Queries;
using HireBridge.Domain.Ats;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Common;
using HireBridge.Domain.Identity;
using HireBridge.Domain.Identity.Enums;
using HireBridge.Domain.Jobs.Enums;
using HireBridge.Infrastructure.Persistence;
using MediatR;
using Microsoft.EntityFrameworkCore;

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

        // Apenas vagas publicadas (e públicas) da empresa do slug informado.
        pub.MapGet("/companies/{slug}/jobs", async (string slug, ICompanyRepository companies, IJobRepository jobs, CancellationToken ct) =>
        {
            var company = await companies.GetBySlugAsync(slug, ct);
            if (company is null || company.DeletedAt is not null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Empresa não encontrada.");

            var published = await jobs.ListPublishedByCompanyAsync(company.Id, ct);
            var items = published
                .Where(j => j.Visibility == JobVisibility.Public)
                .Select(j =>
                {
                    var loc = j.Locations.FirstOrDefault();
                    return new PublicJobListItem(j.Id, j.Title, j.Slug, company.TradeName, company.Slug, company.LogoUrl,
                        j.WorkModel.ToString().ToLowerInvariant(), j.ContractType.ToString().ToLowerInvariant(),
                        loc?.City, loc?.State, j.SalaryMinCents, j.SalaryMaxCents, j.SalaryVisible, j.PublishedAt);
                })
                .ToList();
            return Results.Ok(new { data = items });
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

        // Autocomplete de cidades: endereços de empresas + localizações de vagas publicadas.
        pub.MapGet("/locations/autocomplete", async (string? q, HireBridgeDbContext db, CancellationToken ct) =>
        {
            // Remove NUL (0x00): PostgreSQL rejeita o byte em comparações text (erro 22021).
            var term = (q ?? string.Empty).Replace("\0", string.Empty).Trim();
            var pattern = $"%{term}%";

            var addressCities = await db.CompanyAddresses
                .Where(a => a.City != "" && (term == "" || EF.Functions.ILike(a.City, pattern)))
                .Select(a => new { a.City, a.State })
                .Distinct()
                .ToListAsync(ct);

            var jobCities = await db.Jobs
                .Where(j => j.Status == JobStatus.Published && j.DeletedAt == null && j.Visibility == JobVisibility.Public)
                .SelectMany(j => j.Locations)
                .Where(l => l.City != null && l.City != "" && (term == "" || EF.Functions.ILike(l.City!, pattern)))
                .Select(l => new { City = l.City!, State = l.State ?? "" })
                .ToListAsync(ct);

            var items = addressCities.Select(c => new { City = c.City ?? "", State = c.State ?? "" })
                .Concat(jobCities)
                .Where(c => !string.IsNullOrWhiteSpace(c.City))
                .GroupBy(c => $"{c.City.Trim().ToLowerInvariant()}|{c.State.Trim().ToLowerInvariant()}")
                .Select(g => g.First())
                .OrderBy(c => c.City)
                .Take(10)
                .Select(c => new { city = c.City.Trim(), state = c.State.Trim() })
                .ToList();

            return Results.Ok(new { data = items });
        });

        // Banco de talentos público (landing page): cria/atualiza candidato + entrada no banco de talentos.
        // Sem conta existente para o e-mail, cria um usuário pendente de verificação (sem senha utilizável)
        // com perfil mínimo, para que o candidato possa depois redefinir a senha e assumir a conta.
        pub.MapPost("/companies/{slug}/talent-pool", async (string slug, PublicTalentPoolSignupRequest req, HttpContext ctx,
            HireBridgeDbContext db, CancellationToken ct) =>
        {
            if (req is null || string.IsNullOrWhiteSpace(req.FullName) || string.IsNullOrWhiteSpace(req.Email) || req.Consent != true)
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR", "Nome, e-mail e consentimento são obrigatórios.");

            var email = req.Email.Trim().ToLowerInvariant();
            if (!Regex.IsMatch(email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$"))
                return Problem(StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR", "E-mail inválido.");

            var company = await db.Companies.FirstOrDefaultAsync(c => c.Slug == slug.ToLowerInvariant() && c.DeletedAt == null, ct);
            if (company is null)
                return Problem(StatusCodes.Status404NotFound, "NOT_FOUND", "Empresa não encontrada.");

            var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
            if (user is null)
            {
                // Senha aleatória inutilizável; o acesso ocorre via verificação/redefinição de senha.
                var unusablePassword = "!talentpool-" + Convert.ToBase64String(RandomNumberGenerator.GetBytes(24));
                user = User.CreateCandidate(req.FullName.Trim(), email, unusablePassword, req.Phone);
                await db.Users.AddAsync(user, ct);
            }

            var profile = await db.CandidateProfiles.FirstOrDefaultAsync(p => p.UserId == user.Id, ct);
            if (profile is null)
            {
                profile = CandidateProfile.Create(user.Id);
                profile.UpdatePersonal(req.Headline, null, null, null, null, null, null, null, null, null, null, null,
                    req.LinkedinUrl, null, null, null);
                await db.CandidateProfiles.AddAsync(profile, ct);
            }

            var existing = await db.TalentPoolEntries.FirstOrDefaultAsync(t => t.CompanyId == company.Id && t.CandidateId == user.Id, ct);
            if (existing is not null)
                return Results.Ok(new { data = new { id = existing.Id } });

            await db.Consents.AddAsync(Consent.Create(user.Id, ConsentType.TalentPool, "1.0", true,
                ctx.Connection.RemoteIpAddress?.ToString(), ctx.Request.Headers.UserAgent.ToString()), ct);

            var entry = TalentPoolEntry.Create(company.Id, user.Id, company.CreatedBy ?? user.Id,
                "talent_pool", req.Headline, retentionMonths: 24);
            await db.TalentPoolEntries.AddAsync(entry, ct);
            await db.SaveChangesAsync(ct);

            return Results.Created($"/api/v1/public/companies/{company.Slug}/talent-pool/{entry.Id}", new { data = new { id = entry.Id } });
        });

        return app;
    }

    private static IResult Problem(int status, string code, string detail)
        => Results.Problem(title: code, detail: detail, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = code });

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

public sealed record PublicTalentPoolSignupRequest(
    string? FullName, string? Email, string? Phone, string? Headline, string? LinkedinUrl, bool? Consent);
