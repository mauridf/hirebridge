using HireBridge.Application.Ai.Commands.GenerateJobDescription;
using HireBridge.Application.Ai.Common;
using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ai.Commands.GenerateScreeningQuestions;

public sealed record GenerateScreeningQuestionsCommand(Guid UserId, Guid CompanyId, string JobTitle, string[] Skills) : IRequest<Result<AiGenerationResponse>>;

public sealed class GenerateScreeningQuestionsHandler(IAiOrchestrator orchestrator)
    : IRequestHandler<GenerateScreeningQuestionsCommand, Result<AiGenerationResponse>>
{
    public async Task<Result<AiGenerationResponse>> Handle(GenerateScreeningQuestionsCommand cmd, CancellationToken ct)
    {
        var userPrompt = $"Vaga: {cmd.JobTitle}\nSkills: {string.Join(", ", cmd.Skills)}";
        var response = await orchestrator.ExecuteAsync(new AiOrchestratorRequest(
            cmd.UserId, cmd.CompanyId, AiFeature.ScreeningQuestions,
            PromptBuilder.ScreeningQuestionsSystem, userPrompt, 800, 0.6, null, "job", null), ct);

        if (!response.Success) return Result.Failure<AiGenerationResponse>(Error.Validation(response.ErrorMessage ?? "Falha na IA.", response.ErrorCode ?? "AI_ERROR"));
        return Result.Success(new AiGenerationResponse(response.ArtifactId!.Value, "draft", response.Content!, response.Provider, response.InputTokens, response.OutputTokens, response.CostUsd));
    }
}
