using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Content.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Content.Enums;
using MediatR;

namespace HireBridge.Application.Content.Queries;

public sealed record GetPublicCompanyPageQuery(string Slug) : IRequest<Result<PublicCompanyPage>>;

public sealed record PublicCompanyPage(
    PublicCompany Company,
    PublicPage Page,
    IReadOnlyList<PublicJobCard> Jobs);

public sealed record PublicCompany(
    Guid Id, string Name, string Slug, string? LogoUrl, string? About, string? Segment, string? Size,
    string? Website, string? City, string? State, decimal? Latitude, decimal? Longitude);

public sealed record PublicPage(
    string? Headline, string? Subheadline, string? About, string? Culture,
    string BenefitsJson, string SectionsJson, string ThemeJson, string SeoJson);

public sealed record PublicJobCard(
    Guid Id, string Title, string Slug, string WorkModel, string ContractType,
    string? City, string? State, int? SalaryMinCents, int? SalaryMaxCents, bool SalaryVisible, DateTime? PublishedAt);

public sealed class GetPublicCompanyPageHandler(
    ICompanyRepository companies,
    ICompanyAddressRepository addresses,
    ICompanyPageRepository pages,
    IAnalyticsEventService analytics,
    IJobRepository jobs)
    : IRequestHandler<GetPublicCompanyPageQuery, Result<PublicCompanyPage>>
{
    public async Task<Result<PublicCompanyPage>> Handle(GetPublicCompanyPageQuery query, CancellationToken ct)
    {
        var company = await companies.GetBySlugAsync(query.Slug, ct);
        if (company is null || company.DeletedAt is not null)
            return Result.Failure<PublicCompanyPage>(Error.NotFound("NOT_FOUND", "Empresa não encontrada."));

        var page = await pages.GetBySlugAsync(query.Slug, ct);
        if (page is null || page.Status != CompanyPageStatus.Published)
            return Result.Failure<PublicCompanyPage>(Error.NotFound("NOT_FOUND", "Página não publicada."));

        var addr = (await addresses.ListByCompanyAsync(company.Id, ct)).FirstOrDefault(a => a.IsPrimary);
        var publishedJobs = await jobs.ListPublishedByCompanyAsync(company.Id, ct);

        var companyDto = new PublicCompany(company.Id, company.TradeName, company.Slug, company.LogoUrl,
            company.Description, company.Segment, company.Size, company.Website,
            addr?.City, addr?.State, addr?.Latitude, addr?.Longitude);

        var pageDto = new PublicPage(page.Headline, page.Subheadline, page.About, page.Culture,
            page.BenefitsJson, page.SectionsJson, page.ThemeJson, page.SeoJson);

        var jobCards = publishedJobs.Select(j => new PublicJobCard(j.Id, j.Title, j.Slug,
            j.WorkModel.ToString().ToLowerInvariant(), j.ContractType.ToString().ToLowerInvariant(),
            j.Locations.FirstOrDefault()?.City, j.Locations.FirstOrDefault()?.State,
            j.SalaryMinCents, j.SalaryMaxCents, j.SalaryVisible, j.PublishedAt)).ToList();

        await analytics.TrackAsync(company.Id, null, "landing.view", "company_page", page.Id,
            new { slug = company.Slug }, ct);

        return Result.Success(new PublicCompanyPage(companyDto, pageDto, jobCards));
    }
}
