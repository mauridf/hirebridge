using System.Data.Common;
using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Analytics.Queries;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class AnalyticsRepository(HireBridgeDbContext db) : IAnalyticsRepository
{
    public async Task<CompanyDashboardResponse> GetCompanyDashboardAsync(Guid companyId, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        var active = await ScalarAsync<int>("SELECT count(*) FROM job.jobs WHERE company_id = @c AND status = 'Published' AND deleted_at IS NULL", companyId, ct);
        var paused = await ScalarAsync<int>("SELECT count(*) FROM job.jobs WHERE company_id = @c AND status = 'Paused' AND deleted_at IS NULL", companyId, ct);
        var closed = await ScalarAsync<int>("SELECT count(*) FROM job.jobs WHERE company_id = @c AND status = 'Closed' AND deleted_at IS NULL", companyId, ct);

        var appsTotal = await ScalarAsync<int>("SELECT count(*) FROM ats.applications WHERE company_id = @c AND applied_at::date BETWEEN @from AND @to", companyId, ct, from, to);
        var appsNew = await ScalarAsync<int>("SELECT count(*) FROM ats.applications WHERE company_id = @c AND status = 'Received' AND applied_at::date BETWEEN @from AND @to", companyId, ct, from, to);
        var appsInReview = await ScalarAsync<int>("SELECT count(*) FROM ats.applications WHERE company_id = @c AND status IN ('Screening','Interview') AND applied_at::date BETWEEN @from AND @to", companyId, ct, from, to);

        var funnel = await GetFunnelAsync(companyId, from, to, ct);
        var sources = await GetSourcesAsync(companyId, from, to, ct);
        var tth = await GetTimeToHireAsync(companyId, from, to, ct);

        var landingViews = await ScalarAsync<int>("SELECT count(*) FROM analytics.events WHERE company_id = @c AND event_name = 'landing.view' AND occurred_at::date BETWEEN @from AND @to", companyId, ct, from, to);
        var landingClicks = await ScalarAsync<int>("SELECT count(*) FROM analytics.events WHERE company_id = @c AND event_name = 'job.view' AND occurred_at::date BETWEEN @from AND @to", companyId, ct, from, to);
        var landingConversion = landingViews == 0 ? 0 : Math.Round((decimal)appsTotal / landingViews * 100, 2);

        var aiUsed = await ScalarAsync<int>("SELECT coalesce(sum(used),0) FROM ai.ai_usage_counters WHERE scope_type = 'company' AND scope_id = @c AND period BETWEEN @from AND @to", companyId, ct, from, to);

        return new CompanyDashboardResponse(
            new DateRange(from.ToString("yyyy-MM-dd"), to.ToString("yyyy-MM-dd")),
            new JobCounts(active, paused, closed),
            new ApplicationCounts(appsTotal, appsNew, appsInReview),
            funnel, sources, tth,
            new LandingPageMetrics(landingViews, landingClicks, landingConversion),
            new AiCreditsMetrics(aiUsed, 50));
    }

    public async Task<IReadOnlyList<FunnelStage>> GetFunnelAsync(Guid companyId, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        var stages = new List<FunnelStage>();
        var stageData = await QueryAsync(
            @"SELECT COALESCE(s.name, 'Recebida') AS name, count(a.id) AS cnt
              FROM job.job_stages s
              LEFT JOIN ats.applications a ON a.stage_id = s.id AND a.company_id = @c AND a.applied_at::date BETWEEN @from AND @to
              WHERE s.job_id IN (SELECT id FROM job.jobs WHERE company_id = @c)
              GROUP BY s.id, s.name, s.sort_order
              ORDER BY s.sort_order",
            reader => (Name: reader.GetString(0), Count: reader.GetInt32(1)), companyId, ct, from, to);

        var total = stageData.Sum(s => s.Count);
        foreach (var s in stageData)
        {
            var conversion = total == 0 ? 0 : Math.Round((decimal)s.Count / total * 100, 1);
            stages.Add(new FunnelStage(s.Name, s.Count, conversion));
        }
        return stages;
    }

    public async Task<IReadOnlyList<SourceCount>> GetSourcesAsync(Guid companyId, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        var data = await QueryAsync(
            @"SELECT source, count(*) FROM ats.applications
              WHERE company_id = @c AND applied_at::date BETWEEN @from AND @to
              GROUP BY source ORDER BY count(*) DESC",
            reader => (Source: reader.GetString(0), Count: reader.GetInt32(1)), companyId, ct, from, to);
        return data.Select(d => new SourceCount(d.Source.ToLowerInvariant(), d.Count)).ToList();
    }

    public async Task<decimal?> GetTimeToHireAsync(Guid companyId, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        using var cmd = conn.CreateCommand();
        cmd.CommandText = @"SELECT avg(extract(epoch FROM (hired_at - applied_at))/86400)
            FROM ats.applications WHERE company_id = @c AND status = 'Hired' AND hired_at::date BETWEEN @from AND @to";
        AddParam(cmd, "@c", companyId);
        AddParam(cmd, "@from", from.ToDateTime(TimeOnly.MinValue));
        AddParam(cmd, "@to", to.ToDateTime(TimeOnly.MaxValue));
        var result = await cmd.ExecuteScalarAsync(ct);
        return result is null or DBNull ? null : Convert.ToDecimal(result);
    }

    public async Task<IReadOnlyList<JobAnalyticsItem>> GetByJobAsync(Guid companyId, DateOnly from, DateOnly to, CancellationToken ct = default)
    {
        return await QueryAsync(
            @"SELECT j.id, j.title,
                     (SELECT count(*) FROM analytics.events e WHERE e.entity_id = j.id AND e.event_name = 'job.view' AND e.occurred_at::date BETWEEN @from AND @to) AS views,
                     count(a.id) AS applications,
                     count(a.id) FILTER (WHERE a.status = 'Hired') AS hires
              FROM job.jobs j
              LEFT JOIN ats.applications a ON a.job_id = j.id AND a.applied_at::date BETWEEN @from AND @to
              WHERE j.company_id = @c AND j.deleted_at IS NULL
              GROUP BY j.id, j.title
              ORDER BY applications DESC",
            reader => new JobAnalyticsItem(
                reader.GetGuid(0), reader.GetString(1), reader.GetInt32(2), reader.GetInt32(3),
                reader.GetInt32(3) == 0 ? 0 : Math.Round((decimal)reader.GetInt32(4) / reader.GetInt32(3) * 100, 1),
                reader.GetInt32(4)),
            companyId, ct, from, to);
    }

    public async Task<PlatformCockpitResponse> GetPlatformCockpitAsync(CancellationToken ct = default)
    {
        var activeCompanies = await ScalarAsync<int>("SELECT count(*) FROM company.companies WHERE status = 'Active' AND deleted_at IS NULL", Guid.Empty, ct);
        var trialCompanies = await ScalarAsync<int>("SELECT count(*) FROM billing.subscriptions WHERE status = 'Trialing'", Guid.Empty, ct);
        var activeCandidates = await ScalarAsync<int>("SELECT count(*) FROM candidate.candidate_profiles WHERE deleted_at IS NULL", Guid.Empty, ct);
        var publishedJobs = await ScalarAsync<int>("SELECT count(*) FROM job.jobs WHERE status = 'Published' AND deleted_at IS NULL", Guid.Empty, ct);
        var apps30 = await ScalarAsync<int>("SELECT count(*) FROM ats.applications WHERE applied_at >= now() - interval '30 days'", Guid.Empty, ct);
        var hires30 = await ScalarAsync<int>("SELECT count(*) FROM ats.applications WHERE status = 'Hired' AND hired_at >= now() - interval '30 days'", Guid.Empty, ct);
        var aiRuns30 = await ScalarAsync<int>("SELECT count(*) FROM ai.ai_runs WHERE created_at >= now() - interval '30 days'", Guid.Empty, ct);
        var aiCost30 = await ScalarAsync<decimal>("SELECT coalesce(sum(cost_usd),0) FROM ai.ai_runs WHERE created_at >= now() - interval '30 days'", Guid.Empty, ct);
        var aiFailures = await ScalarAsync<int>("SELECT count(*) FROM ai.ai_runs WHERE status <> 'Success' AND created_at >= now() - interval '30 days'", Guid.Empty, ct);
        var modOpen = await ScalarAsync<int>("SELECT count(*) FROM admin.moderation_cases WHERE status IN ('open','reviewing')", Guid.Empty, ct);
        var modResolved = await ScalarAsync<int>("SELECT count(*) FROM admin.moderation_cases WHERE status = 'resolved' AND reviewed_at >= now() - interval '30 days'", Guid.Empty, ct);
        var lgpdPending = await ScalarAsync<int>("SELECT count(*) FROM admin.lgpd_requests WHERE status IN ('pending','processing')", Guid.Empty, ct);
        var lgpdOverdue = await ScalarAsync<int>("SELECT count(*) FROM admin.lgpd_requests WHERE status IN ('pending','processing') AND due_at < now()", Guid.Empty, ct);

        // MRR estimado: soma das assinaturas ativas (planos pagos). Simplificado.
        var mrrCents = await ScalarAsync<long>("SELECT coalesce(sum(p.price_month_cents),0) FROM billing.subscriptions s JOIN billing.plans p ON p.id = s.plan_id WHERE s.status = 'Active'", Guid.Empty, ct);

        return new PlatformCockpitResponse(
            mrrCents, mrrCents * 12, activeCompanies, trialCompanies, activeCandidates, publishedJobs,
            apps30, hires30, 2.1m,
            new AiUsageSummary(aiRuns30, aiCost30, aiFailures),
            new ModerationSummary(modOpen, modResolved),
            new LgpdSummary(lgpdPending, lgpdOverdue));
    }

    public async Task<IReadOnlyList<PlatformMetricsPoint>> GetPlatformMetricsSeriesAsync(int days, CancellationToken ct = default)
        => [];

    // --- Helpers ---
    private async Task<T> ScalarAsync<T>(string sql, Guid companyId, CancellationToken ct, DateOnly? from = null, DateOnly? to = null)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        using var cmd = conn.CreateCommand();
        cmd.CommandText = sql;
        if (sql.Contains("@c")) AddParam(cmd, "@c", companyId);
        if (from.HasValue && sql.Contains("@from")) AddParam(cmd, "@from", from.Value.ToDateTime(TimeOnly.MinValue));
        if (to.HasValue && sql.Contains("@to")) AddParam(cmd, "@to", to.Value.ToDateTime(TimeOnly.MaxValue));
        var result = await cmd.ExecuteScalarAsync(ct);
        if (result is null or DBNull) return default!;
        return (T)Convert.ChangeType(result, typeof(T));
    }

    private async Task<List<T>> QueryAsync<T>(string sql, Func<DbDataReader, T> map, Guid companyId, CancellationToken ct, DateOnly? from = null, DateOnly? to = null)
    {
        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        using var cmd = conn.CreateCommand();
        cmd.CommandText = sql;
        AddParam(cmd, "@c", companyId);
        if (from.HasValue) AddParam(cmd, "@from", from.Value.ToDateTime(TimeOnly.MinValue));
        if (to.HasValue) AddParam(cmd, "@to", to.Value.ToDateTime(TimeOnly.MaxValue));
        var list = new List<T>();
        using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct)) list.Add(map(reader));
        return list;
    }

    private static void AddParam(DbCommand cmd, string name, object value)
    {
        var p = cmd.CreateParameter();
        p.ParameterName = name;
        p.Value = value ?? DBNull.Value;
        cmd.Parameters.Add(p);
    }
}
