using HireBridge.Application.Jobs.Commands.CreateJob;
using HireBridge.Application.Jobs.Commands.JobLifecycle;
using HireBridge.Application.Jobs.Commands.SetJobConfiguration;
using HireBridge.Application.Jobs.Commands.UpdateJob;
using HireBridge.Application.Jobs.Queries;
using HireBridge.Domain.Common;
using HireBridge.Domain.Jobs.Enums;
using MediatR;

namespace HireBridge.Api.Endpoints;

public static class JobEndpoints
{
    public static IEndpointRouteBuilder MapJobEndpoints(this IEndpointRouteBuilder app)
    {
        // Rotas da empresa
        var companyJobs = app.MapGroup("/api/v1/companies/{companyId:guid}/jobs")
            .WithTags("Jobs").RequireAuthorization();

        companyJobs.MapGet("", async (Guid companyId, string? status, string? q, int? page, int? pageSize, string? sort,
            HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetJobsQuery(GetUserId(ctx), companyId, status, q, page ?? 1, pageSize ?? 20, sort ?? "-PublishedAt"), ct);
            return result.IsSuccess ? Results.Ok(ToPaged(result.Value)) : ToProblem(result.Error);
        });

        companyJobs.MapPost("", async (Guid companyId, CreateJobRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new CreateJobCommand(GetUserId(ctx), companyId, req.Title, req.Area,
                ParseEnum<Seniority>(req.Seniority), ParseEnum<EducationLevel>(req.EducationLevel),
                ParseEnum<WorkModel>(req.WorkModel), ParseEnum<WorkPeriod>(req.WorkPeriod),
                ParseEnum<ContractType>(req.ContractType), req.Description, req.Responsibilities,
                req.Requirements, req.NiceToHave, req.SalaryMinCents, req.SalaryMaxCents, req.SalaryVisible ?? true,
                req.VacanciesCount ?? 1, req.IsPcd ?? false, req.ContactName, req.ContactEmail, req.ContactPhone);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess
                ? Results.Created($"/api/v1/jobs/{result.Value.Id}", new { data = result.Value })
                : ToProblem(result.Error);
        });

        // Rotas da vaga
        var jobs = app.MapGroup("/api/v1/jobs").WithTags("Jobs").RequireAuthorization();

        jobs.MapGet("/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetJobQuery(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        jobs.MapPatch("/{id:guid}", async (Guid id, UpdateJobRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var cmd = new UpdateJobCommand(GetUserId(ctx), id, req.Title, req.Area, req.Department,
                ParseEnum<Seniority>(req.Seniority), ParseEnum<EducationLevel>(req.EducationLevel),
                ParseEnum<WorkModel>(req.WorkModel), ParseEnum<WorkPeriod>(req.WorkPeriod),
                ParseEnum<ContractType>(req.ContractType), req.Description, req.Responsibilities,
                req.Requirements, req.NiceToHave, req.SalaryMinCents, req.SalaryMaxCents, req.SalaryVisible ?? true,
                req.VacanciesCount ?? 1, req.IsPcd ?? false, req.IsConfidential ?? false,
                req.ContactName, req.ContactEmail, req.ContactPhone, req.RequireResume ?? true, req.RequireCoverLetter ?? false);
            var result = await sender.Send(cmd, ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        jobs.MapDelete("/{id:guid}", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new ArchiveJobCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        jobs.MapPost("/{id:guid}/publish", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new PublishJobCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        jobs.MapPost("/{id:guid}/pause", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new PauseJobCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        jobs.MapPost("/{id:guid}/resume", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new ResumeJobCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        jobs.MapPost("/{id:guid}/close", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new CloseJobCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        jobs.MapPost("/{id:guid}/duplicate", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new DuplicateJobCommand(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.Created($"/api/v1/jobs/{result.Value.Id}", new { data = result.Value }) : ToProblem(result.Error);
        });

        jobs.MapGet("/{id:guid}/stats", async (Guid id, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetJobStatsQuery(GetUserId(ctx), id), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        });

        jobs.MapPut("/{id:guid}/location", async (Guid id, SetJobLocationRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new SetJobLocationCommand(GetUserId(ctx), id, req.Zipcode, req.Street, req.Number,
                req.Complement, req.District, req.City, req.State, req.Country ?? "BR", req.IsRemoteAnywhere, req.Latitude, req.Longitude), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        jobs.MapPut("/{id:guid}/skills", async (Guid id, SetJobSkillsRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var skills = req.Skills.Select(s => new JobSkillInput(s.SkillId, s.IsRequired, s.Weight, s.MinYears, s.Level)).ToList();
            var result = await sender.Send(new SetJobSkillsCommand(GetUserId(ctx), id, skills), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        jobs.MapPut("/{id:guid}/benefits", async (Guid id, SetJobBenefitsRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var benefits = req.Benefits.Select(b => new JobBenefitInput(b.Name, b.Description, b.ValueCents, b.SortOrder)).ToList();
            var result = await sender.Send(new SetJobBenefitsCommand(GetUserId(ctx), id, benefits), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        jobs.MapPut("/{id:guid}/stages", async (Guid id, SetJobStagesRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var stages = req.Stages.Select(s => new JobStageInput(s.Name, ParseEnum<StageKind>(s.Kind), s.SortOrder, s.SlaDays)).ToList();
            var result = await sender.Send(new SetJobStagesCommand(GetUserId(ctx), id, stages), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        jobs.MapPost("/{id:guid}/screening-questions", async (Guid id, AddScreeningQuestionRequest req, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new AddScreeningQuestionCommand(GetUserId(ctx), id, req.Question,
                ParseEnum<ScreeningQuestionKind>(req.Kind), req.Options, req.IsRequired, req.IsKnockout, req.ExpectedAnswer, req.SortOrder), ct);
            return result.IsSuccess ? Results.Created($"/api/v1/jobs/{id}/screening-questions/{result.Value}", new { data = new { id = result.Value } }) : ToProblem(result.Error);
        });

        jobs.MapDelete("/{id:guid}/screening-questions/{qId:guid}", async (Guid id, Guid qId, HttpContext ctx, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new RemoveScreeningQuestionCommand(GetUserId(ctx), id, qId), ct);
            return result.IsSuccess ? Results.NoContent() : ToProblem(result.Error);
        });

        // Skills (busca)
        app.MapGet("/api/v1/skills", async (string? q, ISender sender, CancellationToken ct) =>
        {
            var result = await sender.Send(new GetSkillsQuery(q), ct);
            return result.IsSuccess ? Results.Ok(new { data = result.Value }) : ToProblem(result.Error);
        }).WithTags("Skills").RequireAuthorization();

        return app;
    }

    private static Guid GetUserId(HttpContext ctx) => Guid.Parse(ctx.User.FindFirst("sub")!.Value);

    private static T ParseEnum<T>(string value) where T : struct, Enum
        => Enum.TryParse<T>(value, ignoreCase: true, out var parsed) ? parsed : default;

    private static object ToPaged<T>(PagedResult<T> p) => new
    {
        data = p.Items,
        meta = new { page = p.Page, pageSize = p.PageSize, total = p.Total, totalPages = p.TotalPages }
    };

    private static IResult ToProblem(Error error)
    {
        var status = error.Code switch
        {
            "VALIDATION_ERROR" or "INVALID_TOKEN" or "JOB_NOT_READY" or "JOB_INVALID_TRANSITION" => StatusCodes.Status422UnprocessableEntity,
            "TENANT_FORBIDDEN" or "FORBIDDEN" => StatusCodes.Status403Forbidden,
            "NOT_FOUND" => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status400BadRequest
        };
        return Results.Problem(title: error.Code, detail: error.Message, statusCode: status,
            extensions: new Dictionary<string, object?> { ["code"] = error.Code });
    }
}

// --- Requests ---
public sealed record CreateJobRequest(
    string Title, string? Area, string Seniority, string EducationLevel, string WorkModel, string WorkPeriod,
    string ContractType, string Description, string? Responsibilities, string? Requirements, string? NiceToHave,
    int? SalaryMinCents, int? SalaryMaxCents, bool? SalaryVisible, int? VacanciesCount, bool? IsPcd,
    string ContactName, string ContactEmail, string? ContactPhone);

public sealed record UpdateJobRequest(
    string Title, string? Area, string? Department, string Seniority, string EducationLevel, string WorkModel,
    string WorkPeriod, string ContractType, string Description, string? Responsibilities, string? Requirements,
    string? NiceToHave, int? SalaryMinCents, int? SalaryMaxCents, bool? SalaryVisible, int? VacanciesCount,
    bool? IsPcd, bool? IsConfidential, string ContactName, string ContactEmail, string? ContactPhone,
    bool? RequireResume, bool? RequireCoverLetter);

public sealed record SetJobLocationRequest(string? Zipcode, string? Street, string? Number, string? Complement,
    string? District, string? City, string? State, string? Country, bool IsRemoteAnywhere, decimal? Latitude, decimal? Longitude);

public sealed record JobSkillRequest(Guid SkillId, bool IsRequired, decimal Weight, decimal? MinYears, string? Level);
public sealed record SetJobSkillsRequest(List<JobSkillRequest> Skills);

public sealed record JobBenefitRequest(string Name, string? Description, int? ValueCents, int SortOrder);
public sealed record SetJobBenefitsRequest(List<JobBenefitRequest> Benefits);

public sealed record JobStageRequest(string Name, string Kind, int SortOrder, int? SlaDays);
public sealed record SetJobStagesRequest(List<JobStageRequest> Stages);

public sealed record AddScreeningQuestionRequest(string Question, string Kind, string? Options,
    bool IsRequired, bool IsKnockout, string? ExpectedAnswer, int SortOrder);
