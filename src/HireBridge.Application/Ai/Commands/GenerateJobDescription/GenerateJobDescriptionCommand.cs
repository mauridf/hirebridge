using HireBridge.Application.Ai.Common;
using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ai.Commands.GenerateJobDescription;

public sealed record GenerateJobDescriptionCommand(
    Guid UserId, Guid CompanyId, string Title, string? Area, string Seniority,
    string WorkModel, string[] Skills, string Tone = "inclusive", string Language = "pt-BR")
    : IRequest<Result<AiGenerationResponse>>;

public sealed record AiGenerationResponse(Guid ArtifactId, string Status, string Content, string? Provider, int? InputTokens, int? OutputTokens, decimal? CostUsd);

public sealed class GenerateJobDescriptionHandler(IAiOrchestrator orchestrator)
    : IRequestHandler<GenerateJobDescriptionCommand, Result<AiGenerationResponse>>
{
    public async Task<Result<AiGenerationResponse>> Handle(GenerateJobDescriptionCommand cmd, CancellationToken ct)
    {
        var userPrompt = $"""
            Título: {cmd.Title}
            Área: {cmd.Area ?? "não informada"}
            Senioridade: {cmd.Seniority}
            Modelo: {cmd.WorkModel}
            Skills: {string.Join(", ", cmd.Skills)}
            Tom: {cmd.Tone}
            Idioma: {cmd.Language}
            """;

        var response = await orchestrator.ExecuteAsync(new AiOrchestratorRequest(
            cmd.UserId, cmd.CompanyId, AiFeature.JobDescription,
            PromptBuilder.JobDescriptionSystem, userPrompt,
            1500, 0.7, null, "job", null), ct);

        if (!response.Success) return Result.Failure<AiGenerationResponse>(Error.Validation(response.ErrorMessage ?? "Falha na IA.", response.ErrorCode ?? "AI_ERROR"));

        return Result.Success(new AiGenerationResponse(response.ArtifactId!.Value, "draft", response.Content!, response.Provider, response.InputTokens, response.OutputTokens, response.CostUsd));
    }
}
