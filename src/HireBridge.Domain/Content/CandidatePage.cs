using HireBridge.Domain.Common;
using HireBridge.Domain.Content.Enums;

namespace HireBridge.Domain.Content;

/// <summary>
/// Perfil público opt-in do candidato. Alinhado a content.candidate_pages.
/// </summary>
public sealed class CandidatePage : AggregateRoot
{
    public Guid UserId { get; private set; }
    public string Slug { get; private set; } = default!;
    public string? Headline { get; private set; }
    public string? About { get; private set; }
    public string SectionsJson { get; private set; } = "[]";
    public string ThemeJson { get; private set; } = "{}";
    public string SeoJson { get; private set; } = "{}";
    public CompanyPageStatus Status { get; private set; } = CompanyPageStatus.Draft;
    public DateTime? PublishedAt { get; private set; }
    public long ViewsCount { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private CandidatePage() { }

    public static CandidatePage Create(Guid userId, string slug)
    {
        return new CandidatePage
        {
            UserId = userId,
            Slug = slug.Trim().ToLowerInvariant()
        };
    }

    public void UpdateContent(string? headline, string? about, string sectionsJson, string themeJson, string seoJson)
    {
        Headline = headline;
        About = about;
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

    public void ChangeSlug(string slug)
    {
        Slug = slug.Trim().ToLowerInvariant();
        UpdatedAt = DateTime.UtcNow;
    }

    public void IncrementViews()
    {
        ViewsCount++;
    }
}
