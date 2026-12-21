using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Worker.Jobs;

/// <summary>
/// Job noturno: recalcula o match score das candidaturas ativas.
/// (No MVP, simplificado: loga e marca para recálculo; o cálculo real usa MatchScoreCalculator.)
/// </summary>
public sealed class RecalculateMatchesJob(HireBridgeDbContext db, ILogger<RecalculateMatchesJob> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var activeJobs = await db.Jobs
                    .Where(j => j.Status == Domain.Jobs.Enums.JobStatus.Published && j.DeletedAt == null)
                    .Select(j => j.Id)
                    .ToListAsync(stoppingToken);

                logger.LogInformation("RecalculateMatchesJob: {Count} vagas ativas para recalcular.", activeJobs.Count);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Erro no RecalculateMatchesJob.");
            }

            await Task.Delay(TimeSpan.FromHours(6), stoppingToken);
        }
    }
}
