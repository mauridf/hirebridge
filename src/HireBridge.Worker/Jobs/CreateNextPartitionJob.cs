using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Worker.Jobs;

/// <summary>
/// Job mensal: cria a partição do próximo mês para analytics.events e admin.audit_logs.
/// </summary>
public sealed class CreateNextPartitionJob(HireBridgeDbContext db, ILogger<CreateNextPartitionJob> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var next = DateTime.UtcNow.AddMonths(1);
                var from = new DateTime(next.Year, next.Month, 1, 0, 0, 0, DateTimeKind.Utc);
                var to = from.AddMonths(1);
                var suffix = from.ToString("yyyy_MM");

                var sql = $@"
                    DO $$
                    BEGIN
                        IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'events_{suffix}') THEN
                            CREATE TABLE analytics.events_{suffix} PARTITION OF analytics.events
                            FOR VALUES FROM ('{from:yyyy-MM-dd}') TO ('{to:yyyy-MM-dd}');
                        END IF;
                        IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'audit_logs_{suffix}') THEN
                            CREATE TABLE admin.audit_logs_{suffix} PARTITION OF admin.audit_logs
                            FOR VALUES FROM ('{from:yyyy-MM-dd}') TO ('{to:yyyy-MM-dd}');
                        END IF;
                    END $$;";
                await db.Database.ExecuteSqlRawAsync(sql, stoppingToken);
                logger.LogInformation("Partições {Suffix} verificadas/criadas.", suffix);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Erro ao criar partições.");
            }

            await Task.Delay(TimeSpan.FromDays(30), stoppingToken);
        }
    }
}
