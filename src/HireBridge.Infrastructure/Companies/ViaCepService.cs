using System.Text.Json;
using HireBridge.Application.Companies.Abstractions;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HireBridge.Infrastructure.Companies;

/// <summary>
/// Consulta de CEP via ViaCEP com cache in-memory (1h).
/// </summary>
public sealed class ViaCepService(
    HttpClient http,
    IMemoryCache cache,
    IConfiguration config,
    ILogger<ViaCepService> logger) : ICepService
{
    private readonly string _baseUrl = config["Geo:ViaCepBaseUrl"] ?? "https://viacep.com.br/ws";

    public async Task<CepResult?> LookupAsync(string zipcode, CancellationToken ct = default)
    {
        var digits = new string(zipcode.Where(char.IsDigit).ToArray());
        if (digits.Length != 8) return null;

        var cacheKey = $"cep:{digits}";
        if (cache.TryGetValue(cacheKey, out CepResult? cached))
            return cached;

        try
        {
            var url = $"{_baseUrl.TrimEnd('/')}/{digits}/json/";
            var response = await http.GetAsync(url, ct);
            if (!response.IsSuccessStatusCode) return null;

            using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
            var root = doc.RootElement;
            if (root.TryGetProperty("erro", out var erro) && erro.GetBoolean())
                return null;

            var result = new CepResult(
                Zipcode: digits,
                Street: root.GetProperty("logradouro").GetString() ?? "",
                Complement: root.GetProperty("complemento").GetString(),
                District: root.GetProperty("bairro").GetString(),
                City: root.GetProperty("localidade").GetString() ?? "",
                State: root.GetProperty("uf").GetString() ?? "");

            cache.Set(cacheKey, result, TimeSpan.FromHours(1));
            return result;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Falha ao consultar CEP {Zipcode}", digits);
            return null;
        }
    }
}
