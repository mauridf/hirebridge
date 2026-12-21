using System.Diagnostics;
using System.Text;
using System.Text.Json;
using HireBridge.Application.Ai.Abstractions;
using Microsoft.Extensions.Configuration;

namespace HireBridge.Infrastructure.Ai;

public sealed class OllamaProvider(HttpClient http, IConfiguration config) : ILlmProvider
{
    public string Name => "ollama";
    private readonly string _baseUrl = (config["Ai:OllamaBaseUrl"] ?? "http://localhost:11434").TrimEnd('/');
    private readonly string _model = config["Ai:OllamaModel"] ?? "llama3.1";

    public async Task<LlmResponse> CompleteAsync(LlmRequest request, CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        var payload = new
        {
            model = _model,
            stream = false,
            messages = new[]
            {
                new { role = "system", content = request.SystemPrompt },
                new { role = "user", content = request.UserPrompt }
            }
        };

        using var req = new HttpRequestMessage(HttpMethod.Post, $"{_baseUrl}/api/chat")
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };

        var res = await http.SendAsync(req, ct);
        sw.Stop();

        if (!res.IsSuccessStatusCode)
            throw new HttpRequestException($"Ollama {res.StatusCode}");

        using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));
        var content = doc.RootElement.GetProperty("message").GetProperty("content").GetString() ?? "";
        return new LlmResponse(content, 0, 0, _model, sw.Elapsed, Name);
    }

    public Task<float[]> EmbedAsync(string text, CancellationToken ct) => throw new NotSupportedException();
}
