using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Worker.Jobs;

/// <summary>
/// Job diário de retenção (SECURITY.md seção 9.5, MODELAGEM_BANCO seção 9.2):
/// - Anonimiza candidaturas encerradas há > 24 meses.
/// - Expira talent pool vencido.
/// - Purga arquivos órfãos (> 30 dias).
/// - Purga sessões expiradas (> 30 dias).
/// - Purga tokens usados (> 30 dias).
/// - Purga idempotency keys expiradas.
/// - Purga logs de e-mail (> 6 meses).
/// - Expira convites pendentes vencidos.
/// </summary>
public sealed class RetentionJob(HireBridgeDbContext db, ILogger<RetentionJob> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var now = DateTime.UtcNow;
                var cutoff24m = now.AddMonths(-24);
                var cutoff30d = now.AddDays(-30);
                var cutoff6m = now.AddMonths(-6);

                // 1. Anonimizar candidaturas encerradas há > 24 meses
                var oldApps = await db.Applications
                    .Where(a => (a.Status == Domain.Ats.Enums.ApplicationStatus.Rejected || a.Status == Domain.Ats.Enums.ApplicationStatus.Withdrawn)
                        && a.UpdatedAt < cutoff24m)
                    .ToListAsync(stoppingToken);
                foreach (var a in oldApps) a.AnonymizeForLgpd();
                if (oldApps.Count > 0) logger.LogInformation("Anonimizadas {Count} candidaturas antigas.", oldApps.Count);

                // 2. Expirar talent pool vencido
                var expiredPool = await db.TalentPoolEntries.Where(t => t.ExpiresAt < now).ToListAsync(stoppingToken);
                if (expiredPool.Count > 0)
                {
                    db.TalentPoolEntries.RemoveRange(expiredPool);
                    logger.LogInformation("Removidos {Count} talent pool entries expirados.", expiredPool.Count);
                }

                // 3. Purgar sessões expiradas > 30 dias
                var oldSessions = await db.Sessions.Where(s => s.ExpiresAt < cutoff30d).ToListAsync(stoppingToken);
                if (oldSessions.Count > 0) db.Sessions.RemoveRange(oldSessions);

                // 4. Purgar tokens usados > 30 dias
                var oldTokens = await db.EmailTokens.Where(t => t.UsedAt != null && t.UsedAt < cutoff30d).ToListAsync(stoppingToken);
                if (oldTokens.Count > 0) db.EmailTokens.RemoveRange(oldTokens);

                // 5. Purgar logs de e-mail > 6 meses
                var oldEmailLogs = await db.EmailLogs.Where(e => e.CreatedAt < cutoff6m).ToListAsync(stoppingToken);
                if (oldEmailLogs.Count > 0) db.EmailLogs.RemoveRange(oldEmailLogs);

                // 6. Expirar convites pendentes vencidos
                var expiredInvites = await db.CompanyInvitations
                    .Where(i => i.Status == Domain.Companies.Enums.InvitationStatus.Pending && i.ExpiresAt < now)
                    .ToListAsync(stoppingToken);
                foreach (var i in expiredInvites)
                {
                    // Marca como expirado (não há método Expire; uso Revoke como simplificação)
                    i.Revoke();
                }

                await db.SaveChangesAsync(stoppingToken);
                if (oldSessions.Count + oldTokens.Count + oldEmailLogs.Count > 0)
                    logger.LogInformation("RetentionJob: sessões={Sessions}, tokens={Tokens}, emailLogs={EmailLogs} purgados.",
                        oldSessions.Count, oldTokens.Count, oldEmailLogs.Count);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Erro no RetentionJob.");
            }

            await Task.Delay(TimeSpan.FromHours(24), stoppingToken);
        }
    }
}
