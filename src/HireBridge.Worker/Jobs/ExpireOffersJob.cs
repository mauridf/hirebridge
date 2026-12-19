using HireBridge.Domain.Ats.Enums;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Worker.Jobs;

/// <summary>
/// Job periódico: marca como expiradas as propostas com status Sent e ExpiresAt &lt; agora.
/// </summary>
public sealed class ExpireOffersJob(HireBridgeDbContext db, ILogger<ExpireOffersJob> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var now = DateTime.UtcNow;
                var expired = await db.Offers
                    .Where(o => o.Status == OfferStatus.Sent && o.ExpiresAt < now)
                    .ToListAsync(stoppingToken);

                if (expired.Count > 0)
                {
                    foreach (var o in expired) o.MarkExpired();
                    await db.SaveChangesAsync(stoppingToken);
                    logger.LogInformation("{Count} propostas expiradas marcadas.", expired.Count);
                }
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Erro no ExpireOffersJob.");
            }

            await Task.Delay(TimeSpan.FromMinutes(15), stoppingToken);
        }
    }
}
