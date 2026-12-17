namespace HireBridge.Worker;

/// <summary>
/// Placeholder do worker. Será substituído por Hangfire + outbox consumer na E07/E03.
/// Mantém o processo vivo para o Render não considerar o worker como "exited".
/// </summary>
public sealed class WorkerPlaceholder(ILogger<WorkerPlaceholder> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        logger.LogInformation("HireBridge.Worker iniciado (placeholder). Aguardando jobs...");

        while (!stoppingToken.IsCancellationRequested)
        {
            await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
        }

        logger.LogInformation("HireBridge.Worker encerrado.");
    }
}
