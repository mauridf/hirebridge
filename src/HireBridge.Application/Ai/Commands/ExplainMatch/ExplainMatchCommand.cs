using HireBridge.Application.Ai.Commands.GenerateJobDescription;
using HireBridge.Application.Ai.Common;
using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ai.Commands.ExplainMatch;

public sealed record ExplainMatchCommand(Guid UserId, Guid? CompanyId, string MatchBreakdownJson) : IRequest<Result<AiGenerationResponse>>;

public sealed class ExplainMatchHandler(IAiOrchestrator orchestrator)
    : IRequestHandler<ExplainMatchCommand, Result<AiGenerationResponse>>
{
    public async Task<Result<AiGenerationResponse>> Handle(ExplainMatchCommand cmd, CancellationToken ct)
    {
        var userPrompt = $"Breakdown do match (JSON): {cmd.MatchBreakdownJson}";
        var response = await orchestrator.ExecuteAsync(new AiOrchestratorRequest(
            cmd.UserId, cmd.CompanyId, AiFeature.MatchExplanation,
            PromptBuilder.MatchExplanationSystem, userPrompt, 1200, 0.3, null, "match", null), ct);

        if (!response.Success) return Result.Failure<AiGenerationResponse>(Error.Validation(response.ErrorMessage ?? "Falha na IA.", response.ErrorCode ?? "AI_ERROR"));
        return Result.Success(new AiGenerationResponse(response.ArtifactId!.Value, "draft", response.Content!, response.Provider, response.InputTokens, response.OutputTokens, response.CostUsd));
    }
}
