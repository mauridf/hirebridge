using System.Diagnostics;
using System.Text;
using System.Text.Json;
using HireBridge.Application.Ai.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HireBridge.Infrastructure.Ai;

public sealed class GroqProvider(HttpClient http, IConfiguration config, ILogger<GroqProvider> logger) : ILlmProvider
{
    public string Name => "groq";
    private readonly string? _apiKey = config["Ai:GroqApiKey"];
    private readonly string _model = config["Ai:GroqModel"] ?? "llama-3.3-70b-versatile";

    public async Task<LlmResponse> CompleteAsync(LlmRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(_apiKey))
            throw new InvalidOperationException("Groq API key não configurada.");

        var sw = Stopwatch.StartNew();
        var payload = new
        {
            model = _model,
            temperature = request.Temperature,
            max_tokens = request.MaxTokens,
            messages = new[]
            {
                new { role = "system", content = request.SystemPrompt },
                new { role = "user", content = request.UserPrompt }
            }
        };

        using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.groq.com/openai/v1/chat/completions")
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
        req.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", _apiKey);

        var res = await http.SendAsync(req, ct);
        sw.Stop();

        if (!res.IsSuccessStatusCode)
        {
            var body = await res.Content.ReadAsStringAsync(ct);
            logger.LogWarning("Groq erro {Status}: {Body}", res.StatusCode, body);
            throw new HttpRequestException($"Groq {res.StatusCode}");
        }

        using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));
        var content = doc.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString() ?? "";
        var usage = doc.RootElement.GetProperty("usage");
        var inputTokens = usage.GetProperty("prompt_tokens").GetInt32();
        var outputTokens = usage.GetProperty("completion_tokens").GetInt32();

        return new LlmResponse(content, inputTokens, outputTokens, _model, sw.Elapsed, Name);
    }

    public Task<float[]> EmbedAsync(string text, CancellationToken ct) => throw new NotSupportedException();
}
