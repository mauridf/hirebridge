namespace HireBridge.Application.Ai.Abstractions;

public interface ILlmProviderRouter
{
    Task<LlmResponse?> CompleteAsync(LlmRequest request, CancellationToken ct = default);
}
