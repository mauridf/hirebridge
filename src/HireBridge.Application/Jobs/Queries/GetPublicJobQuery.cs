using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Jobs.Enums;
using MediatR;

namespace HireBridge.Application.Jobs.Queries;

public sealed record GetPublicJobQuery(string Slug) : IRequest<Result<PublicJobDetail>>;

public sealed record PublicJobDetail(
    Guid Id, string Title, string Slug, string Description, string? Responsibilities, string? Requirements,
    string? NiceToHave, string WorkModel, string WorkPeriod, string ContractType, string Seniority,
    string EducationLevel, int? SalaryMinCents, int? SalaryMaxCents, bool SalaryVisible,
    bool IsPcd, string? City, string? State, decimal? Latitude, decimal? Longitude,
    DateTime? PublishedAt, DateTime? ExpiresAt,
    PublicCompanyInfo Company, IReadOnlyList<PublicJobBenefit> Benefits, IReadOnlyList<PublicJobSkill> Skills);

public sealed record PublicCompanyInfo(Guid Id, string Name, string Slug, string? LogoUrl, string? About, string? City, string? State);
public sealed record PublicJobBenefit(string Name, string? Description);
public sealed record PublicJobSkill(Guid SkillId, string Name, bool IsRequired, string? Level);

public sealed class GetPublicJobHandler(
    IJobRepository jobs,
    ICompanyRepository companies,
    ICompanyAddressRepository addresses,
    IAnalyticsEventService analytics,
    ISkillRepository skills)
    : IRequestHandler<GetPublicJobQuery, Result<PublicJobDetail>>
{
    public async Task<Result<PublicJobDetail>> Handle(GetPublicJobQuery query, CancellationToken ct)
    {
        var job = await jobs.GetBySlugAsync(query.Slug, ct);
        if (job is null || job.Status != JobStatus.Published || job.DeletedAt is not null)
            return Result.Failure<PublicJobDetail>(Error.NotFound("NOT_FOUND", "Vaga não encontrada."));

        var company = await companies.GetByIdAsync(job.CompanyId, ct);
        var addr = (await addresses.ListByCompanyAsync(job.CompanyId, ct)).FirstOrDefault(a => a.IsPrimary);
        var loc = job.Locations.FirstOrDefault();

        var benefitDtos = job.Benefits.Select(b => new PublicJobBenefit(b.Name, b.Description)).ToList();
        var skillDtos = new List<PublicJobSkill>();
        foreach (var js in job.Skills)
        {
            var skill = await skills.GetByIdAsync(js.SkillId, ct);
            if (skill is not null)
                skillDtos.Add(new PublicJobSkill(skill.Id, skill.Name, js.IsRequired, js.Level));
        }

        var companyInfo = new PublicCompanyInfo(company!.Id, company.TradeName, company.Slug, company.LogoUrl,
            company.Description, addr?.City, addr?.State);

        await analytics.TrackAsync(job.CompanyId, null, "job.view", "job", job.Id,
            new { slug = job.Slug }, ct);

        return Result.Success(new PublicJobDetail(job.Id, job.Title, job.Slug, job.Description, job.Responsibilities,
            job.Requirements, job.NiceToHave, job.WorkModel.ToString().ToLowerInvariant(),
            job.WorkPeriod.ToString().ToLowerInvariant(), job.ContractType.ToString().ToLowerInvariant(),
            job.Seniority.ToString().ToLowerInvariant(), job.EducationLevel.ToString().ToLowerInvariant(),
            job.SalaryMinCents, job.SalaryMaxCents, job.SalaryVisible, job.IsPcd,
            loc?.City ?? addr?.City, loc?.State ?? addr?.State, loc?.Latitude ?? addr?.Latitude, loc?.Longitude ?? addr?.Longitude,
            job.PublishedAt, job.ExpiresAt, companyInfo, benefitDtos, skillDtos));
    }
}
