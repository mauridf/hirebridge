using HireBridge.Application.Ai.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HireBridge.Infrastructure.Ai;

/// <summary>
/// Roteia chamadas de IA com fallback: OpenAI → Groq → Ollama.
/// Alinhado ao IA_E_MATCHING seção 3.3 e 12 (fallback/modo degradado).
/// </summary>
public sealed class ProviderRouter(
    OpenAiProvider openAi,
    GroqProvider groq,
    OllamaProvider ollama,
    IConfiguration config,
    ILogger<ProviderRouter> logger) : ILlmProviderRouter
{
    private readonly string _defaultProvider = config["Ai:DefaultProvider"] ?? "openai";
    private readonly bool _aiEnabled = bool.TryParse(config["Ai:Enabled"], out var enabled) && enabled;

    public async Task<LlmResponse?> CompleteAsync(LlmRequest request, CancellationToken ct = default)
    {
        if (!_aiEnabled)
        {
            logger.LogInformation("IA desabilitada (Ai:Enabled=false).");
            return null;
        }

        var providers = new List<ILlmProvider>();
        if (_defaultProvider.Equals("openai", StringComparison.OrdinalIgnoreCase))
            providers.AddRange([openAi, groq, ollama]);
        else if (_defaultProvider.Equals("groq", StringComparison.OrdinalIgnoreCase))
            providers.AddRange([groq, openAi, ollama]);
        else
            providers.AddRange([ollama, openAi, groq]);

        foreach (var provider in providers)
        {
            try
            {
                return await provider.CompleteAsync(request, ct);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Provedor {Provider} falhou; tentando próximo.", provider.Name);
            }
        }

        logger.LogError("Todos os provedores de IA falharam.");
        return null;
    }
}
