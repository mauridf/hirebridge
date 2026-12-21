using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Candidates;

/// <summary>
/// Perfil do candidato. Alinhado a candidate.candidate_profiles (MODELAGEM_BANCO seção 5.4).
/// PK é o UserId (1:1 com iam.users).
/// </summary>
public sealed class CandidateProfile : AggregateRoot
{
    public Guid UserId { get; private set; }
    public string? Headline { get; private set; }
    public string? Summary { get; private set; }
    public DateOnly? BirthDate { get; private set; }
    public string? Pronouns { get; private set; }
    public string? Zipcode { get; private set; }
    public string? Street { get; private set; }
    public string? Number { get; private set; }
    public string? Complement { get; private set; }
    public string? District { get; private set; }
    public string? City { get; private set; }
    public string? State { get; private set; }
    public string Country { get; private set; } = "BR";
    public decimal? Latitude { get; private set; }
    public decimal? Longitude { get; private set; }
    public string? LinkedinUrl { get; private set; }
    public string? GithubUrl { get; private set; }
    public string? PortfolioUrl { get; private set; }
    public string? WebsiteUrl { get; private set; }
    public string? DesiredRole { get; private set; }
    public string? DesiredSeniority { get; private set; }
    public int? DesiredSalaryCents { get; private set; }
    public string SalaryCurrency { get; private set; } = "BRL";
    public Availability? Availability { get; private set; }
    public bool WillingToRelocate { get; private set; }
    public CandidateVisibility Visibility { get; private set; } = CandidateVisibility.Private;
    public short Completeness { get; private set; }
    public short? AtsScore { get; private set; }
    public bool IsPcd { get; private set; }
    public string? PcdDescription { get; private set; }
    public string? Gender { get; private set; }
    public string? RaceColor { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime? DeletedAt { get; private set; }

    public string? SearchVector { get; private set; }
    public float[]? Embedding { get; private set; }

    private CandidateProfile() { }

    public static CandidateProfile Create(Guid userId)
    {
        return new CandidateProfile
        {
            UserId = userId,
            Visibility = CandidateVisibility.Private,
            Completeness = 0
        };
    }

    public void UpdatePersonal(
        string? headline,
        string? summary,
        DateOnly? birthDate,
        string? pronouns,
        string? zipcode,
        string? street,
        string? number,
        string? complement,
        string? district,
        string? city,
        string? state,
        string? country,
        string? linkedinUrl,
        string? githubUrl,
        string? portfolioUrl,
        string? websiteUrl)
    {
        Headline = headline;
        Summary = summary;
        BirthDate = birthDate;
        Pronouns = pronouns;
        Zipcode = zipcode;
        Street = street;
        Number = number;
        Complement = complement;
        District = district;
        City = city;
        State = state;
        Country = string.IsNullOrWhiteSpace(country) ? "BR" : country.ToUpperInvariant();
        LinkedinUrl = linkedinUrl;
        GithubUrl = githubUrl;
        PortfolioUrl = portfolioUrl;
        WebsiteUrl = websiteUrl;
        UpdatedAt = DateTime.UtcNow;
    }

    public void UpdatePreferences(
        string? desiredRole,
        string? desiredSeniority,
        int? desiredSalaryCents,
        Availability? availability,
        bool willingToRelocate)
    {
        DesiredRole = desiredRole;
        DesiredSeniority = desiredSeniority;
        DesiredSalaryCents = desiredSalaryCents;
        Availability = availability;
        WillingToRelocate = willingToRelocate;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetVisibility(CandidateVisibility visibility)
    {
        Visibility = visibility;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetSensitiveData(bool isPcd, string? pcdDescription, string? gender, string? raceColor)
    {
        IsPcd = isPcd;
        PcdDescription = isPcd ? pcdDescription : null;
        Gender = gender;
        RaceColor = raceColor;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetGeocoding(decimal? latitude, decimal? longitude)
    {
        Latitude = latitude;
        Longitude = longitude;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetCompleteness(short completeness)
    {
        Completeness = (short)Math.Clamp((int)completeness, 0, 100);
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetAtsScore(short? score)
    {
        AtsScore = score;
        UpdatedAt = DateTime.UtcNow;
    }

    public bool CanApply() => Completeness >= 40;

    public void SoftDelete()
    {
        DeletedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }
}
