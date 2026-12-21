using HireBridge.Domain.Ai;
using HireBridge.Domain.Ai.Enums;

namespace HireBridge.Application.Ai.Common;

public sealed record AiOrchestratorRequest(
    Guid? UserId,
    Guid? CompanyId,
    AiFeature Feature,
    string SystemPrompt,
    string UserPrompt,
    int MaxTokens,
    double Temperature,
    string? JsonSchema,
    string? EntityType,
    Guid? EntityId);

public sealed record AiOrchestratorResponse(
    bool Success,
    string? ErrorCode,
    string? ErrorMessage,
    string? Content,
    Guid? ArtifactId,
    string? Provider,
    string? Model,
    int? InputTokens,
    int? OutputTokens,
    decimal? CostUsd);

public interface IAiOrchestrator
{
    Task<AiOrchestratorResponse> ExecuteAsync(AiOrchestratorRequest request, CancellationToken ct = default);
}
