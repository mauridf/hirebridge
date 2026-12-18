using System.Text.Json;
using HireBridge.Application.Companies.Abstractions;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HireBridge.Infrastructure.Companies;

/// <summary>
/// Geocoding via Nominatim (OpenStreetMap) com cache in-memory (24h).
/// Respeita o User-Agent exigido pela política de uso do Nominatim.
/// </summary>
public sealed class NominatimGeocodingService(
    HttpClient http,
    IMemoryCache cache,
    IConfiguration config,
    ILogger<NominatimGeocodingService> logger) : IGeocodingService
{
    private readonly string _baseUrl = config["Geo:NominatimBaseUrl"] ?? "https://nominatim.openstreetmap.org";
    private readonly string _userAgent = config["Geo:UserAgent"] ?? "HireBridge/1.0 (dev@hirebridge.local)";

    public async Task<GeoPoint?> GeocodeAsync(string address, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(address)) return null;

        var cacheKey = $"geo:{address.Trim().ToLowerInvariant()}";
        if (cache.TryGetValue(cacheKey, out GeoPoint? cached))
            return cached;

        try
        {
            var url = $"{_baseUrl.TrimEnd('/')}/search?q={Uri.EscapeDataString(address)}&format=json&limit=1&countrycodes=br";
            using var request = new HttpRequestMessage(HttpMethod.Get, url);
            request.Headers.UserAgent.ParseAdd(_userAgent);

            var response = await http.SendAsync(request, ct);
            if (!response.IsSuccessStatusCode) return null;

            using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
            if (doc.RootElement.GetArrayLength() == 0) return null;

            var first = doc.RootElement[0];
            var lat = decimal.Parse(first.GetProperty("lat").GetString()!, System.Globalization.CultureInfo.InvariantCulture);
            var lon = decimal.Parse(first.GetProperty("lon").GetString()!, System.Globalization.CultureInfo.InvariantCulture);

            var point = new GeoPoint(lat, lon);
            cache.Set(cacheKey, point, TimeSpan.FromHours(24));
            return point;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao geocodificar {Address}", address);
            return null;
        }
    }
}
