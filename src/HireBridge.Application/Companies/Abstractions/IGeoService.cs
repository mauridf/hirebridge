namespace HireBridge.Application.Companies.Abstractions;

public sealed record CepResult(
    string Zipcode,
    string Street,
    string? Complement,
    string? District,
    string City,
    string State);

public sealed record GeoPoint(decimal Latitude, decimal Longitude);

public interface ICepService
{
    Task<CepResult?> LookupAsync(string zipcode, CancellationToken ct = default);
}

public interface IGeocodingService
{
    Task<GeoPoint?> GeocodeAsync(string address, CancellationToken ct = default);
}
