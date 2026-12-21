namespace HireBridge.Application.Ai.Abstractions;

public sealed record LlmRequest(
    string SystemPrompt,
    string UserPrompt,
    string? JsonSchema,
    int MaxTokens,
    double Temperature,
    string Feature);

public sealed record LlmResponse(
    string Content,
    int InputTokens,
    int OutputTokens,
    string Model,
    TimeSpan Latency,
    string Provider);

public interface ILlmProvider
{
    string Name { get; }
    Task<LlmResponse> CompleteAsync(LlmRequest request, CancellationToken ct);
    Task<float[]> EmbedAsync(string text, CancellationToken ct);
}
