using HireBridge.Application.Ai.Commands.GenerateJobDescription;
using HireBridge.Application.Ai.Common;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ai.Commands.AnalyzeResumeWithAi;

public sealed record AnalyzeResumeWithAiCommand(Guid UserId, Guid ResumeId, Guid? JobId) : IRequest<Result<AiGenerationResponse>>;

public sealed class AnalyzeResumeWithAiHandler(
    ICandidateResumeRepository resumes,
    IAiOrchestrator orchestrator)
    : IRequestHandler<AnalyzeResumeWithAiCommand, Result<AiGenerationResponse>>
{
    public async Task<Result<AiGenerationResponse>> Handle(AnalyzeResumeWithAiCommand cmd, CancellationToken ct)
    {
        var resume = await resumes.GetByIdAsync(cmd.ResumeId, cmd.UserId, ct);
        if (resume is null) return Result.Failure<AiGenerationResponse>(Error.NotFound());

        var userPrompt = $"Currículo (JSON): {resume.ContentJson}";
        var response = await orchestrator.ExecuteAsync(new AiOrchestratorRequest(
            cmd.UserId, null, AiFeature.ResumeAnalysis,
            PromptBuilder.ResumeAnalysisSystem, userPrompt, 3000, 0.2, null, "resume", cmd.ResumeId), ct);

        if (!response.Success) return Result.Failure<AiGenerationResponse>(Error.Validation(response.ErrorMessage ?? "Falha na IA.", response.ErrorCode ?? "AI_ERROR"));
        return Result.Success(new AiGenerationResponse(response.ArtifactId!.Value, "draft", response.Content!, response.Provider, response.InputTokens, response.OutputTokens, response.CostUsd));
    }
}
