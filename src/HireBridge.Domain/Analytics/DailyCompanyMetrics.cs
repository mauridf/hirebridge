using HireBridge.Domain.Common;

namespace HireBridge.Domain.Analytics;

/// <summary>
/// Métricas diárias agregadas por empresa. Alinhado a analytics.daily_company_metrics.
/// </summary>
public sealed class DailyCompanyMetrics : Entity
{
    public Guid CompanyId { get; private set; }
    public DateOnly Day { get; private set; }
    public int ActiveJobs { get; private set; }
    public int NewJobs { get; private set; }
    public int JobViews { get; private set; }
    public int LandingViews { get; private set; }
    public int Applications { get; private set; }
    public int Interviews { get; private set; }
    public int Offers { get; private set; }
    public int Hires { get; private set; }
    public decimal? AvgMatchScore { get; private set; }
    public decimal? AvgTimeToHireDays { get; private set; }

    private DailyCompanyMetrics() { }

    public static DailyCompanyMetrics Create(Guid companyId, DateOnly day)
        => new() { CompanyId = companyId, Day = day };

    public void SetValues(int activeJobs, int newJobs, int jobViews, int landingViews, int applications,
        int interviews, int offers, int hires, decimal? avgMatchScore, decimal? avgTimeToHireDays)
    {
        ActiveJobs = activeJobs;
        NewJobs = newJobs;
        JobViews = jobViews;
        LandingViews = landingViews;
        Applications = applications;
        Interviews = interviews;
        Offers = offers;
        Hires = hires;
        AvgMatchScore = avgMatchScore;
        AvgTimeToHireDays = avgTimeToHireDays;
    }
}
