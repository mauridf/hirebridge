using HireBridge.Domain.Common;

namespace HireBridge.Domain.Companies;

/// <summary>
/// Endereço da empresa. Alinhado a company.company_addresses (MODELAGEM_BANCO seção 5.2).
/// </summary>
public sealed class CompanyAddress : Entity
{
    public Guid CompanyId { get; private set; }
    public string Label { get; private set; } = "Sede";
    public string Zipcode { get; private set; } = default!;
    public string Street { get; private set; } = default!;
    public string? Number { get; private set; }
    public string? Complement { get; private set; }
    public string? District { get; private set; }
    public string City { get; private set; } = default!;
    public string State { get; private set; } = default!;
    public string Country { get; private set; } = "BR";
    public decimal? Latitude { get; private set; }
    public decimal? Longitude { get; private set; }
    public DateTime? GeocodedAt { get; private set; }
    public bool IsPrimary { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private CompanyAddress() { }

    public static CompanyAddress Create(
        Guid companyId,
        string zipcode,
        string street,
        string? number,
        string? complement,
        string? district,
        string city,
        string state,
        string country,
        bool isPrimary,
        string label = "Sede")
    {
        return new CompanyAddress
        {
            CompanyId = companyId,
            Label = label,
            Zipcode = zipcode.Trim(),
            Street = street.Trim(),
            Number = number,
            Complement = complement,
            District = district,
            City = city.Trim(),
            State = state.Trim().ToUpperInvariant(),
            Country = string.IsNullOrWhiteSpace(country) ? "BR" : country.Trim().ToUpperInvariant(),
            IsPrimary = isPrimary
        };
    }

    public void SetGeocoding(decimal? latitude, decimal? longitude)
    {
        Latitude = latitude;
        Longitude = longitude;
        GeocodedAt = latitude.HasValue && longitude.HasValue ? DateTime.UtcNow : null;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Update(
        string label,
        string zipcode,
        string street,
        string? number,
        string? complement,
        string? district,
        string city,
        string state,
        string country)
    {
        Label = label;
        Zipcode = zipcode.Trim();
        Street = street.Trim();
        Number = number;
        Complement = complement;
        District = district;
        City = city.Trim();
        State = state.Trim().ToUpperInvariant();
        Country = string.IsNullOrWhiteSpace(country) ? "BR" : country.Trim().ToUpperInvariant();
        UpdatedAt = DateTime.UtcNow;
    }
}
