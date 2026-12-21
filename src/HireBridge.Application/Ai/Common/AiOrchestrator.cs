using System.Text.Json;
using HireBridge.Application.Ai.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Ai;
using HireBridge.Domain.Ai.Enums;
using Microsoft.Extensions.Logging;

namespace HireBridge.Application.Ai.Common;

/// <summary>
/// Pipeline de IA: valida quota → redige PII → monta prompt → chama router (fallback) →
/// valida saída → registra run + artefato → consome crédito (só em sucesso).
/// Alinhado ao IA_E_MATCHING seção 3.2.
/// </summary>
public sealed class AiOrchestrator(
    ILlmProviderRouter router,
    IQuotaService quota,
    IAiRunRepository runs,
    IAiArtifactRepository artifacts,
    IUnitOfWork uow,
    ILogger<AiOrchestrator> logger) : IAiOrchestrator
{
    public async Task<AiOrchestratorResponse> ExecuteAsync(AiOrchestratorRequest request, CancellationToken ct = default)
    {
        // 1. Valida quota
        if (!await quota.CanUseAsync(request.CompanyId, request.UserId, request.Feature, ct))
            return Fail("AI_QUOTA_EXCEEDED", "Créditos de IA esgotados para este plano.");

        // 2. Redige PII
        var redactedUserPrompt = PiiRedactor.Redact(request.UserPrompt);

        // 3. Chama router (fallback)
        var llmRequest = new LlmRequest(
            request.SystemPrompt, redactedUserPrompt, request.JsonSchema,
            request.MaxTokens, request.Temperature, request.Feature.ToString());

        LlmResponse? response = null;
        try
        {
            response = await router.CompleteAsync(llmRequest, ct);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Erro no roteador de IA.");
        }

        if (response is null)
        {
            await RecordRun(request, "none", "none", AiRunStatus.Failed, null, null, null, null, "AI_PROVIDER_UNAVAILABLE", ct);
            await uow.SaveChangesAsync(ct);
            return Fail("AI_PROVIDER_UNAVAILABLE", "Todos os provedores de IA estão indisponíveis.");
        }

        // 4. Valida saída
        var content = OutputValidator.ExtractJson(response.Content);
        if (OutputValidator.ContainsBlockedContent(content))
        {
            await RecordRun(request, response.Provider, response.Model, AiRunStatus.Blocked, response.InputTokens, response.OutputTokens, null, (int)response.Latency.TotalMilliseconds, "AI_BLOCKED", ct);
            await uow.SaveChangesAsync(ct);
            return Fail("AI_BLOCKED", "Conteúdo gerado foi bloqueado por política.");
        }

        // 5. Registra run
        var run = await RecordRun(request, response.Provider, response.Model, AiRunStatus.Success, response.InputTokens, response.OutputTokens, EstimateCost(response), (int)response.Latency.TotalMilliseconds, null, ct);

        // 6. Registra artefato (rascunho)
        var artifact = AiArtifact.Create(run.Id, request.UserId, request.CompanyId,
            request.Feature.ToString().ToLowerInvariant(), request.EntityType, request.EntityId, content);
        await artifacts.AddAsync(artifact, ct);

        // 7. Consome crédito (só em sucesso)
        await quota.ConsumeAsync(request.CompanyId, request.UserId, request.Feature, ct);

        await uow.SaveChangesAsync(ct);

        return new AiOrchestratorResponse(true, null, null, content, artifact.Id,
            response.Provider, response.Model, response.InputTokens, response.OutputTokens, EstimateCost(response));
    }

    private async Task<AiRun> RecordRun(AiOrchestratorRequest req, string provider, string model, AiRunStatus status,
        int? inputTokens, int? outputTokens, decimal? cost, int? latency, string? errorCode, CancellationToken ct)
    {
        var run = AiRun.Create(req.UserId, req.CompanyId, req.Feature, provider, model,
            inputTokens, outputTokens, cost, latency, null, null, status, errorCode);
        await runs.AddAsync(run, ct);
        return run;
    }

    private static decimal? EstimateCost(LlmResponse r)
    {
        // Estimativa simplificada: US$ 0.00015/1k input, US$ 0.0006/1k output (gpt-4.1-mini).
        const decimal inputPer1k = 0.00015m;
        const decimal outputPer1k = 0.0006m;
        return (r.InputTokens / 1000m) * inputPer1k + (r.OutputTokens / 1000m) * outputPer1k;
    }

    private static AiOrchestratorResponse Fail(string code, string message)
        => new(false, code, message, null, null, null, null, null, null, null);
}
