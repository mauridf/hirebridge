using HireBridge.Application.Candidates.Commands.ManageCertificationsAndProjects;
using HireBridge.Application.Candidates.Commands.ManageEducation;
using HireBridge.Application.Candidates.Commands.ManageExperiences;
using HireBridge.Application.Candidates.Commands.RecalculateCompleteness;
using HireBridge.Application.Candidates.Commands.SetCandidatePreference;
using HireBridge.Application.Candidates.Commands.SetSkillsAndLanguages;
using HireBridge.Application.Candidates.Commands.SetVisibility;
using HireBridge.Application.Candidates.Commands.UpdatePersonalData;
using HireBridge.Application.Candidates.Commands.UpdatePreferences;
using HireBridge.Application.Candidates.Queries;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class CandidateEndpoints
{
    public static IEndpointRouteBuilder MapCandidateEndpoints(this IEndpointRouteBuilder app)
    {
        var me = app.MapGroup("/api/v1/candidates/me").WithTags("Candidates").RequireAuthorization();

        // Perfil
        me.MapGet("/profile", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetProfileQuery(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        me.MapPut("/profile", async (UpdatePersonalDataRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new UpdatePersonalDataCommand(GetUserId(ctx), req.Headline, req.Summary, req.BirthDate,
                req.Pronouns, req.Zipcode, req.Street, req.Number, req.Complement, req.District,
                req.City, req.State, req.Country, req.LinkedinUrl, req.GithubUrl, req.PortfolioUrl, req.WebsiteUrl);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        me.MapPut("/preferences", async (UpdatePreferencesRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new UpdatePreferencesCommand(GetUserId(ctx), req.DesiredRole, req.DesiredSeniority,
                req.DesiredSalaryCents, ParseNullableEnum<Availability>(req.Availability), req.WillingToRelocate);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        me.MapPatch("/visibility", async (SetVisibilityRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new SetVisibilityCommand(GetUserId(ctx), ParseEnum<CandidateVisibility>(req.Visibility)), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        // Experiências
        me.MapGet("/experiences", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetProfileQuery(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value.Experiences }) : ToProblem(result.Error);
        });

        me.MapPost("/experiences", async (CreateExperienceRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new CreateExperienceCommand(GetUserId(ctx), req.CompanyName, req.Title, req.EmploymentType,
                req.Location, req.WorkModel, req.StartDate, req.EndDate, req.IsCurrent, req.Description,
                req.AchievementsJson ?? "[]", req.Skills ?? [], req.SortOrder);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Created($"/api/v1/candidates/me/experiences/{result.Value}", new { data = new { id = result.Value } }) : ToProblem(result.Error);
        });

        me.MapPatch("/experiences/{id:guid}", async (Guid id, UpdateExperienceRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new UpdateExperienceCommand(GetUserId(ctx), id, req.CompanyName, req.Title, req.EmploymentType,
                req.Location, req.WorkModel, req.StartDate, req.EndDate, req.IsCurrent, req.Description,
                req.AchievementsJson ?? "[]", req.Skills ?? [], req.SortOrder);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        me.MapDelete("/experiences/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new DeleteExperienceCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        // Formação
        me.MapPost("/education", async (CreateEducationRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new CreateEducationCommand(GetUserId(ctx), req.Institution, req.Degree, req.FieldOfStudy,
                req.Level, req.StartYear, req.EndYear, ParseEnum<EducationStatus>(req.Status ?? "completed"), req.Description);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.Created($"/api/v1/candidates/me/education/{result.Value}", new { data = new { id = result.Value } }) : ToProblem(result.Error);
        });

        me.MapPatch("/education/{id:guid}", async (Guid id, UpdateEducationRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new UpdateEducationCommand(GetUserId(ctx), id, req.Institution, req.Degree, req.FieldOfStudy,
                req.Level, req.StartYear, req.EndYear, ParseEnum<EducationStatus>(req.Status ?? "completed"), req.Description);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        me.MapDelete("/education/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new DeleteEducationCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        // Skills e idiomas
        me.MapPut("/skills", async (SetSkillsRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var inputs = req.Skills.Select(s => new SkillInput(s.SkillId, ParseEnum<SkillLevel>(s.Level), s.YearsExperience, s.Evidence)).ToList();
            var result = await sender.Send(new SetSkillsCommand(GetUserId(ctx), inputs), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        me.MapPut("/languages", async (SetLanguagesRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var inputs = req.Languages.Select(l => new LanguageInput(l.Language, ParseEnum<LanguageProficiency>(l.Proficiency))).ToList();
            var result = await sender.Send(new SetLanguagesCommand(GetUserId(ctx), inputs), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        // Certificações e projetos
        me.MapPost("/certifications", async (CreateCertificationRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new CreateCertificationCommand(GetUserId(ctx), req.Name, req.Issuer, req.IssueDate, req.ExpiryDate, req.CredentialUrl), ct);
            return result.IsSuccess ? Results.Created($"/api/v1/candidates/me/certifications/{result.Value}", new { data = new { id = result.Value } }) : ToProblem(result.Error);
        });

        me.MapDelete("/certifications/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new DeleteCertificationCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        me.MapPost("/projects", async (CreateProjectRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new CreateProjectCommand(GetUserId(ctx), req.Name, req.Description, req.Url, req.Stack ?? [], req.StartDate, req.EndDate), ct);
            return result.IsSuccess ? Results.Created($"/api/v1/candidates/me/projects/{result.Value}", new { data = new { id = result.Value } }) : ToProblem(result.Error);
        });

        me.MapDelete("/projects/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new DeleteProjectCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        // Preferências detalhadas
        me.MapPut("/candidate-preferences", async (SetCandidatePreferenceRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new SetCandidatePreferenceCommand(GetUserId(ctx), req.DesiredTitles ?? [], req.DesiredLocations ?? [],
                req.DesiredWorkModels ?? [], req.DesiredContracts ?? [], req.DesiredIndustries ?? [],
                req.MinSalaryCents, req.Availability, req.Relocate);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        // Dashboard e completude
        me.MapGet("/dashboard", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetCandidateDashboardQuery(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        me.MapPost("/recalculate-completeness", async (HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new RecalculateCompletenessCommand(GetUserId(ctx)), ct);
            return result.IsSuccess ? Results.Ok(new { data = new { completeness = result.Value } }) : ToProblem(result.Error);
        });

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static T ParseEnum<T>(string value) where T : struct, Enum
        => Enum.TryParse<T>(value, ignoreCase: true, out var parsed) ? parsed : default;

    private static T? ParseNullableEnum<T>(string? value) where T : struct, Enum
        => string.IsNullOrWhiteSpace(value) ? null : (Enum.TryParse<T>(value, ignoreCase: true, out var parsed) ? parsed : null);

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "VALIDATION_ERROR" or "INVALID_TOKEN" => StatusCodes.Status422UnprocessableEntity,
            "TENANT_FORBIDDEN" or "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

// --- Requests ---
public sealed record UpdatePersonalDataRequest(string? Headline, string? Summary, DateOnly? BirthDate, string? Pronouns,
    string? Zipcode, string? Street, string? Number, string? Complement, string? District, string? City, string? State,
    string? Country, string? LinkedinUrl, string? GithubUrl, string? PortfolioUrl, string? WebsiteUrl);

public sealed record UpdatePreferencesRequest(string? DesiredRole, string? DesiredSeniority, int? DesiredSalaryCents,
    string? Availability, bool WillingToRelocate);

public sealed record SetVisibilityRequest(string Visibility);

public sealed record CreateExperienceRequest(string CompanyName, string Title, string? EmploymentType, string? Location,
    string? WorkModel, DateOnly StartDate, DateOnly? EndDate, bool IsCurrent, string? Description,
    string? AchievementsJson, string[]? Skills, int SortOrder);

public sealed record UpdateExperienceRequest(string CompanyName, string Title, string? EmploymentType, string? Location,
    string? WorkModel, DateOnly StartDate, DateOnly? EndDate, bool IsCurrent, string? Description,
    string? AchievementsJson, string[]? Skills, int SortOrder);

public sealed record CreateEducationRequest(string Institution, string Degree, string? FieldOfStudy, string Level,
    int? StartYear, int? EndYear, string? Status, string? Description);

public sealed record UpdateEducationRequest(string Institution, string Degree, string? FieldOfStudy, string Level,
    int? StartYear, int? EndYear, string? Status, string? Description);

public sealed record SkillInputRequest(Guid SkillId, string Level, decimal? YearsExperience, string? Evidence);
public sealed record SetSkillsRequest(List<SkillInputRequest> Skills);

public sealed record LanguageInputRequest(string Language, string Proficiency);
public sealed record SetLanguagesRequest(List<LanguageInputRequest> Languages);

public sealed record CreateCertificationRequest(string Name, string? Issuer, DateOnly? IssueDate, DateOnly? ExpiryDate, string? CredentialUrl);
public sealed record CreateProjectRequest(string Name, string? Description, string? Url, string[]? Stack, DateOnly? StartDate, DateOnly? EndDate);

public sealed record SetCandidatePreferenceRequest(string[]? DesiredTitles, string[]? DesiredLocations,
    string[]? DesiredWorkModels, string[]? DesiredContracts, string[]? DesiredIndustries,
    int? MinSalaryCents, string? Availability, bool Relocate);
