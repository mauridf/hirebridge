using HireBridge.Application.Ai.Commands.GenerateJobDescription;
using HireBridge.Application.Ai.Common;
using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ai.Commands.GenerateCoverLetter;

public sealed record GenerateCoverLetterCommand(Guid UserId, string ResumeSummary, string JobDescription) : IRequest<Result<AiGenerationResponse>>;

public sealed class GenerateCoverLetterHandler(IAiOrchestrator orchestrator)
    : IRequestHandler<GenerateCoverLetterCommand, Result<AiGenerationResponse>>
{
    public async Task<Result<AiGenerationResponse>> Handle(GenerateCoverLetterCommand cmd, CancellationToken ct)
    {
        var userPrompt = $"Currículo: {cmd.ResumeSummary}\nVaga: {cmd.JobDescription}";
        var response = await orchestrator.ExecuteAsync(new AiOrchestratorRequest(
            cmd.UserId, null, AiFeature.CoverLetter,
            PromptBuilder.CoverLetterSystem, userPrompt, 1200, 0.5, null, "cover_letter", null), ct);

        if (!response.Success) return Result.Failure<AiGenerationResponse>(Error.Validation(response.ErrorMessage ?? "Falha na IA.", response.ErrorCode ?? "AI_ERROR"));
        return Result.Success(new AiGenerationResponse(response.ArtifactId!.Value, "draft", response.Content!, response.Provider, response.InputTokens, response.OutputTokens, response.CostUsd));
    }
}
