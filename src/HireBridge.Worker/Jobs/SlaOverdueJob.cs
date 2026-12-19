using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Worker.Jobs;

/// <summary>
/// Job periódico: detecta candidaturas com SLA vencido e (futuramente) notifica o recrutador.
/// Por ora, apenas loga. A notificação será integrada na E21.
/// </summary>
public sealed class SlaOverdueJob(
    HireBridgeDbContext db,
    ILogger<SlaOverdueJob> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var now = DateTime.UtcNow;
                var overdue = await db.Applications
                    .Where(a => a.SlaDueAt != null && a.SlaDueAt < now
                        && a.Status != Domain.Ats.Enums.ApplicationStatus.Hired
                        && a.Status != Domain.Ats.Enums.ApplicationStatus.Rejected
                        && a.Status != Domain.Ats.Enums.ApplicationStatus.Withdrawn)
                    .Select(a => new { a.Id, a.CompanyId, a.JobId, a.SlaDueAt })
                    .ToListAsync(stoppingToken);

                if (overdue.Count > 0)
                    logger.LogWarning("{Count} candidaturas com SLA vencido.", overdue.Count);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Erro no SlaOverdueJob.");
            }

            await Task.Delay(TimeSpan.FromHours(1), stoppingToken);
        }
    }
}
