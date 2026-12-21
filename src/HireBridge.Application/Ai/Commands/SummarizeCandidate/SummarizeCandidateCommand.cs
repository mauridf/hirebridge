using HireBridge.Application.Ai.Commands.GenerateJobDescription;
using HireBridge.Application.Ai.Common;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ai.Commands.SummarizeCandidate;

public sealed record SummarizeCandidateCommand(Guid UserId, Guid CompanyId, Guid CandidateId, string? JobDescription) : IRequest<Result<AiGenerationResponse>>;

public sealed class SummarizeCandidateHandler(
    ICandidateProfileRepository profiles,
    IAiOrchestrator orchestrator)
    : IRequestHandler<SummarizeCandidateCommand, Result<AiGenerationResponse>>
{
    public async Task<Result<AiGenerationResponse>> Handle(SummarizeCandidateCommand cmd, CancellationToken ct)
    {
        var profile = await profiles.GetByUserIdAsync(cmd.CandidateId, ct);
        if (profile is null) return Result.Failure<AiGenerationResponse>(Error.NotFound());

        var userPrompt = $"Perfil: {profile.Headline ?? ""} — {profile.Summary ?? ""}\nVaga: {cmd.JobDescription ?? "não informada"}";
        var response = await orchestrator.ExecuteAsync(new AiOrchestratorRequest(
            cmd.UserId, cmd.CompanyId, AiFeature.CandidateSummary,
            PromptBuilder.CandidateSummarySystem, userPrompt, 1200, 0.2, null, "candidate", cmd.CandidateId), ct);

        if (!response.Success) return Result.Failure<AiGenerationResponse>(Error.Validation(response.ErrorMessage ?? "Falha na IA.", response.ErrorCode ?? "AI_ERROR"));
        return Result.Success(new AiGenerationResponse(response.ArtifactId!.Value, "draft", response.Content!, response.Provider, response.InputTokens, response.OutputTokens, response.CostUsd));
    }
}
