using HireBridge.Application.Ai.Commands.GenerateJobDescription;
using HireBridge.Application.Ai.Common;
using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ai.Commands.GenerateInterviewKit;

public sealed record GenerateInterviewKitCommand(Guid UserId, Guid CompanyId, string JobTitle, string? CandidateSummary) : IRequest<Result<AiGenerationResponse>>;

public sealed class GenerateInterviewKitHandler(IAiOrchestrator orchestrator)
    : IRequestHandler<GenerateInterviewKitCommand, Result<AiGenerationResponse>>
{
    public async Task<Result<AiGenerationResponse>> Handle(GenerateInterviewKitCommand cmd, CancellationToken ct)
    {
        var userPrompt = $"Vaga: {cmd.JobTitle}\nResumo do candidato: {cmd.CandidateSummary ?? "não informado"}";
        var response = await orchestrator.ExecuteAsync(new AiOrchestratorRequest(
            cmd.UserId, cmd.CompanyId, AiFeature.InterviewKit,
            PromptBuilder.InterviewKitSystem, userPrompt, 2000, 0.6, null, "job", null), ct);

        if (!response.Success) return Result.Failure<AiGenerationResponse>(Error.Validation(response.ErrorMessage ?? "Falha na IA.", response.ErrorCode ?? "AI_ERROR"));
        return Result.Success(new AiGenerationResponse(response.ArtifactId!.Value, "draft", response.Content!, response.Provider, response.InputTokens, response.OutputTokens, response.CostUsd));
    }
}
