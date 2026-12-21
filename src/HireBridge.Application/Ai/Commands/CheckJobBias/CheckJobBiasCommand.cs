using HireBridge.Application.Ai.Commands.GenerateJobDescription;
using HireBridge.Application.Ai.Common;
using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ai.Commands.CheckJobBias;

public sealed record CheckJobBiasCommand(Guid UserId, Guid CompanyId, string JobDescription) : IRequest<Result<AiGenerationResponse>>;

public sealed class CheckJobBiasHandler(IAiOrchestrator orchestrator)
    : IRequestHandler<CheckJobBiasCommand, Result<AiGenerationResponse>>
{
    public async Task<Result<AiGenerationResponse>> Handle(CheckJobBiasCommand cmd, CancellationToken ct)
    {
        var response = await orchestrator.ExecuteAsync(new AiOrchestratorRequest(
            cmd.UserId, cmd.CompanyId, AiFeature.BiasCheck,
            PromptBuilder.BiasCheckSystem, cmd.JobDescription, 1000, 0.2, null, "job", null), ct);

        if (!response.Success) return Result.Failure<AiGenerationResponse>(Error.Validation(response.ErrorMessage ?? "Falha na IA.", response.ErrorCode ?? "AI_ERROR"));
        return Result.Success(new AiGenerationResponse(response.ArtifactId!.Value, "draft", response.Content!, response.Provider, response.InputTokens, response.OutputTokens, response.CostUsd));
    }
}
