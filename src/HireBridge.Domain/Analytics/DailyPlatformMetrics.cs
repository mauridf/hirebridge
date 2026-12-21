using HireBridge.Domain.Common;

namespace HireBridge.Domain.Analytics;

/// <summary>
/// Métricas diárias agregadas da plataforma (cockpit). Alinhado a analytics.daily_platform_metrics.
/// </summary>
public sealed class DailyPlatformMetrics : Entity
{
    public DateOnly Day { get; private set; }
    public int ActiveCompanies { get; private set; }
    public int NewCompanies { get; private set; }
    public int ActiveCandidates { get; private set; }
    public int NewCandidates { get; private set; }
    public int PublishedJobs { get; private set; }
    public int Applications { get; private set; }
    public int Hires { get; private set; }
    public long MrrCents { get; private set; }
    public int AiRuns { get; private set; }
    public decimal AiCostUsd { get; private set; }

    private DailyPlatformMetrics() { }

    public static DailyPlatformMetrics Create(DateOnly day)
        => new() { Day = day };

    public void SetValues(int activeCompanies, int newCompanies, int activeCandidates, int newCandidates,
        int publishedJobs, int applications, int hires, long mrrCents, int aiRuns, decimal aiCostUsd)
    {
        ActiveCompanies = activeCompanies;
        NewCompanies = newCompanies;
        ActiveCandidates = activeCandidates;
        NewCandidates = newCandidates;
        PublishedJobs = publishedJobs;
        Applications = applications;
        Hires = hires;
        MrrCents = mrrCents;
        AiRuns = aiRuns;
        AiCostUsd = aiCostUsd;
    }
}
