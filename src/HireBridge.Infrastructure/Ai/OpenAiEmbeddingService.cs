using System.Text;
using System.Text.Json;
using HireBridge.Application.Matching.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HireBridge.Infrastructure.Ai;

/// <summary>
/// Gera embeddings via OpenAI text-embedding-3-small (1536d).
/// Fallback: retorna null se a chave não estiver configurada ou em erro (a busca semântica é degradada, não quebra).
/// </summary>
public sealed class OpenAiEmbeddingService(
    HttpClient http,
    IConfiguration config,
    ILogger<OpenAiEmbeddingService> logger) : IEmbeddingService
{
    private readonly string? _apiKey = config["Ai:OpenAiApiKey"];
    private readonly string _model = config["Ai:EmbeddingModel"] ?? "text-embedding-3-small";

    public async Task<float[]?> GenerateAsync(string text, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_apiKey) || string.IsNullOrWhiteSpace(text)) return null;

        try
        {
            var payload = new { model = _model, input = text };
            using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.openai.com/v1/embeddings")
            {
                Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
            };
            req.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", _apiKey);

            var res = await http.SendAsync(req, ct);
            if (!res.IsSuccessStatusCode)
            {
                logger.LogWarning("OpenAI embeddings falhou: {Status}", res.StatusCode);
                return null;
            }

            using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));
            var arr = doc.RootElement.GetProperty("data")[0].GetProperty("embedding");
            var values = new float[arr.GetArrayLength()];
            for (var i = 0; i < values.Length; i++) values[i] = arr[i].GetSingle();
            return values;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Erro ao gerar embedding.");
            return null;
        }
    }

    public async Task<IReadOnlyList<float[]?>> GenerateBatchAsync(IEnumerable<string> texts, CancellationToken ct = default)
    {
        var results = new List<float[]?>();
        foreach (var t in texts) results.Add(await GenerateAsync(t, ct));
        return results;
    }
}
