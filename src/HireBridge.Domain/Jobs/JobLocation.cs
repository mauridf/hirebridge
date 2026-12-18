using HireBridge.Domain.Common;

namespace HireBridge.Domain.Jobs;

public sealed class JobLocation : Entity
{
    public Guid JobId { get; private set; }
    public string? Label { get; private set; }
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
    public bool IsRemoteAnywhere { get; private set; }
    public bool IsPrimary { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private JobLocation() { }

    public static JobLocation Create(Guid jobId, string? zipcode, string? street, string? number, string? complement,
        string? district, string? city, string? state, string country, bool isRemoteAnywhere, decimal? latitude, decimal? longitude, bool isPrimary)
    {
        return new JobLocation
        {
            JobId = jobId,
            Zipcode = zipcode,
            Street = street,
            Number = number,
            Complement = complement,
            District = district,
            City = city,
            State = state,
            Country = string.IsNullOrWhiteSpace(country) ? "BR" : country.ToUpperInvariant(),
            IsRemoteAnywhere = isRemoteAnywhere,
            Latitude = latitude,
            Longitude = longitude,
            IsPrimary = isPrimary
        };
    }
}
