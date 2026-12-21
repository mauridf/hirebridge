using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Ai;

/// <summary>
/// Execução de IA (auditoria de uso, custo, latência). Alinhado a ai.ai_runs.
/// </summary>
public sealed class AiRun : Entity
{
    public Guid? UserId { get; private set; }
    public Guid? CompanyId { get; private set; }
    public AiFeature Feature { get; private set; }
    public string Provider { get; private set; } = default!;
    public string Model { get; private set; } = default!;
    public AiRunStatus Status { get; private set; }
    public int? InputTokens { get; private set; }
    public int? OutputTokens { get; private set; }
    public decimal? CostUsd { get; private set; }
    public int? LatencyMs { get; private set; }
    public string? PromptHash { get; private set; }
    public string? RequestId { get; private set; }
    public string? ErrorCode { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private AiRun() { }

    public static AiRun Create(Guid? userId, Guid? companyId, AiFeature feature, string provider, string model,
        int? inputTokens, int? outputTokens, decimal? costUsd, int? latencyMs, string? promptHash, string? requestId, AiRunStatus status, string? errorCode = null)
    {
        return new AiRun
        {
            UserId = userId,
            CompanyId = companyId,
            Feature = feature,
            Provider = provider,
            Model = model,
            Status = status,
            InputTokens = inputTokens,
            OutputTokens = outputTokens,
            CostUsd = costUsd,
            LatencyMs = latencyMs,
            PromptHash = promptHash,
            RequestId = requestId,
            ErrorCode = errorCode
        };
    }
}
