using HireBridge.Application.Analytics.Queries;

namespace HireBridge.Application.Analytics.Abstractions;

public interface IAnalyticsRepository
{
    Task<CompanyDashboardResponse> GetCompanyDashboardAsync(Guid companyId, DateOnly from, DateOnly to, CancellationToken ct = default);
    Task<IReadOnlyList<Queries.FunnelStage>> GetFunnelAsync(Guid companyId, DateOnly from, DateOnly to, CancellationToken ct = default);
    Task<IReadOnlyList<Queries.SourceCount>> GetSourcesAsync(Guid companyId, DateOnly from, DateOnly to, CancellationToken ct = default);
    Task<decimal?> GetTimeToHireAsync(Guid companyId, DateOnly from, DateOnly to, CancellationToken ct = default);
    Task<IReadOnlyList<JobAnalyticsItem>> GetByJobAsync(Guid companyId, DateOnly from, DateOnly to, CancellationToken ct = default);
    Task<PlatformCockpitResponse> GetPlatformCockpitAsync(CancellationToken ct = default);
    Task<IReadOnlyList<PlatformMetricsPoint>> GetPlatformMetricsSeriesAsync(int days, CancellationToken ct = default);
}
