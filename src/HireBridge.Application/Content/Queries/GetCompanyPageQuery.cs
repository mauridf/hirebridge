using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Content.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Content.Queries;

public sealed record GetCompanyPageQuery(Guid UserId, Guid CompanyId) : IRequest<Result<CompanyPageDetail>>;
public sealed record CompanyPageDetail(
    Guid Id, Guid CompanyId, string Slug, string? Headline, string? Subheadline, string? About, string? Culture,
    string BenefitsJson, string SectionsJson, string ThemeJson, string SeoJson,
    string Status, string? CustomDomain, DateTime? PublishedAt, long ViewsCount);

public sealed class GetCompanyPageHandler(ICompanyPageRepository pages, IMembershipService memberships)
    : IRequestHandler<GetCompanyPageQuery, Result<CompanyPageDetail>>
{
    public async Task<Result<CompanyPageDetail>> Handle(GetCompanyPageQuery query, CancellationToken ct)
    {
        var m = await memberships.GetActiveAsync(query.UserId, query.CompanyId, ct);
        if (m is null) return Result.Failure<CompanyPageDetail>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso."));
        var page = await pages.GetByCompanyAsync(query.CompanyId, ct);
        if (page is null) return Result.Failure<CompanyPageDetail>(Error.NotFound());
        return Result.Success(new CompanyPageDetail(page.Id, page.CompanyId, page.Slug, page.Headline,
            page.Subheadline, page.About, page.Culture, page.BenefitsJson, page.SectionsJson,
            page.ThemeJson, page.SeoJson, page.Status.ToString().ToLowerInvariant(), page.CustomDomain,
            page.PublishedAt, page.ViewsCount));
    }
}
