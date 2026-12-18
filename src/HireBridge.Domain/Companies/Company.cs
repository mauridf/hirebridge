using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;

namespace HireBridge.Domain.Companies;

/// <summary>
/// Tenant de dados. Alinhado a company.companies (MODELAGEM_BANCO seção 5.2).
/// </summary>
public sealed class Company : AggregateRoot
{
    public string LegalName { get; private set; } = default!;
    public string TradeName { get; private set; } = default!;
    public string Slug { get; private set; } = default!;
    public string? Cnpj { get; private set; }
    public string? Segment { get; private set; }
    public string? Size { get; private set; }
    public string? Description { get; private set; }
    public string? Culture { get; private set; }
    public int? FoundedYear { get; private set; }
    public string? Website { get; private set; }
    public string? Email { get; private set; }
    public string? PhoneE164 { get; private set; }
    public string? LinkedinUrl { get; private set; }
    public string? InstagramUrl { get; private set; }
    public string? LogoUrl { get; private set; }
    public string? CoverUrl { get; private set; }
    public string? PrimaryColor { get; private set; }
    public CompanyStatus Status { get; private set; } = CompanyStatus.Active;
    public DateTime? VerifiedAt { get; private set; }
    public Guid? CreatedBy { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime? DeletedAt { get; private set; }

    private Company() { }

    public static Company Create(
        string legalName,
        string tradeName,
        string slug,
        string? cnpj,
        Guid createdBy)
    {
        return new Company
        {
            LegalName = legalName.Trim(),
            TradeName = tradeName.Trim(),
            Slug = slug.Trim().ToLowerInvariant(),
            Cnpj = string.IsNullOrWhiteSpace(cnpj) ? null : cnpj.Trim(),
            CreatedBy = createdBy,
            Status = CompanyStatus.Active
        };
    }

    public void UpdateProfile(
        string legalName,
        string tradeName,
        string? segment,
        string? size,
        string? description,
        string? culture,
        int? foundedYear,
        string? website,
        string? email,
        string? phoneE164,
        string? linkedinUrl,
        string? instagramUrl)
    {
        LegalName = legalName.Trim();
        TradeName = tradeName.Trim();
        Segment = segment;
        Size = size;
        Description = description;
        Culture = culture;
        FoundedYear = foundedYear;
        Website = website;
        Email = email;
        PhoneE164 = phoneE164;
        LinkedinUrl = linkedinUrl;
        InstagramUrl = instagramUrl;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetBranding(string? logoUrl, string? coverUrl, string? primaryColor)
    {
        LogoUrl = logoUrl;
        CoverUrl = coverUrl;
        PrimaryColor = primaryColor;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Suspend()
    {
        Status = CompanyStatus.Suspended;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Activate()
    {
        Status = CompanyStatus.Active;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SoftDelete()
    {
        Status = CompanyStatus.Deleted;
        DeletedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }
}
