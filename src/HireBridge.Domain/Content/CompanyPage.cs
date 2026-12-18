using HireBridge.Domain.Common;
using HireBridge.Domain.Content.Enums;

namespace HireBridge.Domain.Content;

/// <summary>
/// Landing page pública da empresa. Alinhado a content.company_pages (MODELAGEM_BANCO seção 5.6).
/// </summary>
public sealed class CompanyPage : AggregateRoot
{
    public Guid CompanyId { get; private set; }
    public string Slug { get; private set; } = default!;
    public string? Headline { get; private set; }
    public string? Subheadline { get; private set; }
    public string? About { get; private set; }
    public string? Culture { get; private set; }
    public string BenefitsJson { get; private set; } = "[]";
    public string SectionsJson { get; private set; } = "[]";
    public string ThemeJson { get; private set; } = "{}";
    public string SeoJson { get; private set; } = "{}";
    public CompanyPageStatus Status { get; private set; } = CompanyPageStatus.Draft;
    public string? CustomDomain { get; private set; }
    public DateTime? DomainVerifiedAt { get; private set; }
    public DateTime? PublishedAt { get; private set; }
    public long ViewsCount { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private CompanyPage() { }

    public static CompanyPage Create(Guid companyId, string slug)
    {
        return new CompanyPage
        {
            CompanyId = companyId,
            Slug = slug.Trim().ToLowerInvariant(),
            Status = CompanyPageStatus.Draft
        };
    }

    public void UpdateContent(
        string? headline,
        string? subheadline,
        string? about,
        string? culture,
        string benefitsJson,
        string sectionsJson,
        string themeJson,
        string seoJson)
    {
        Headline = headline;
        Subheadline = subheadline;
        About = about;
        Culture = culture;
        BenefitsJson = string.IsNullOrWhiteSpace(benefitsJson) ? "[]" : benefitsJson;
        SectionsJson = string.IsNullOrWhiteSpace(sectionsJson) ? "[]" : sectionsJson;
        ThemeJson = string.IsNullOrWhiteSpace(themeJson) ? "{}" : themeJson;
        SeoJson = string.IsNullOrWhiteSpace(seoJson) ? "{}" : seoJson;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Publish(DateTime now)
    {
        Status = CompanyPageStatus.Published;
        PublishedAt ??= now;
        UpdatedAt = now;
    }

    public void Unpublish()
    {
        Status = CompanyPageStatus.Draft;
        UpdatedAt = DateTime.UtcNow;
    }

    public void IncrementViews() { ViewsCount++; }

    public void SetCustomDomain(string? domain)
    {
        CustomDomain = string.IsNullOrWhiteSpace(domain) ? null : domain.Trim().ToLowerInvariant();
        DomainVerifiedAt = null;
        UpdatedAt = DateTime.UtcNow;
    }
}
