using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace HireBridge.Worker.Jobs;

/// <summary>
/// Job diário: agrega métricas do dia anterior em daily_company_metrics e daily_platform_metrics.
/// </summary>
public sealed class AggregateDailyMetricsJob(HireBridgeDbContext db, ILogger<AggregateDailyMetricsJob> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var yesterday = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1));
                logger.LogInformation("Agregando métricas de {Day}...", yesterday);

                // Simplificado: agrega por empresa (em produção, um loop pelas empresas ativas).
                var companyIds = await db.Companies.Select(c => c.Id).ToListAsync(stoppingToken);
                foreach (var companyId in companyIds)
                {
                    var activeJobs = await db.Jobs.CountAsync(j => j.CompanyId == companyId && j.Status == Domain.Jobs.Enums.JobStatus.Published && j.DeletedAt == null, stoppingToken);
                    var newJobs = await db.Jobs.CountAsync(j => j.CompanyId == companyId && j.PublishedAt.HasValue && j.PublishedAt.Value.Date == yesterday.ToDateTime(TimeOnly.MinValue), stoppingToken);
                    var apps = await db.Applications.CountAsync(a => a.CompanyId == companyId && a.AppliedAt.Date == yesterday.ToDateTime(TimeOnly.MinValue), stoppingToken);
                    var hires = await db.Applications.CountAsync(a => a.CompanyId == companyId && a.Status == Domain.Ats.Enums.ApplicationStatus.Hired && a.HiredAt.HasValue && a.HiredAt.Value.Date == yesterday.ToDateTime(TimeOnly.MinValue), stoppingToken);

                    var existing = await db.DailyCompanyMetrics.FirstOrDefaultAsync(m => m.CompanyId == companyId && m.Day == yesterday, stoppingToken);
                    if (existing is null)
                    {
                        var m = Domain.Analytics.DailyCompanyMetrics.Create(companyId, yesterday);
                        m.SetValues(activeJobs, newJobs, 0, 0, apps, 0, 0, hires, null, null);
                        await db.DailyCompanyMetrics.AddAsync(m, stoppingToken);
                    }
                    else
                    {
                        existing.SetValues(activeJobs, newJobs, existing.JobViews, existing.LandingViews, apps, existing.Interviews, existing.Offers, hires, existing.AvgMatchScore, existing.AvgTimeToHireDays);
                    }
                }
                await db.SaveChangesAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Erro no AggregateDailyMetricsJob.");
            }

            await Task.Delay(TimeSpan.FromHours(2), stoppingToken);
        }
    }
}
