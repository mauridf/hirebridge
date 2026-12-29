using HireBridge.Application.Matching.Abstractions;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Search;

/// <summary>
/// Busca híbrida: full-text (tsvector) + semântica (pgvector), com score combinado 0.6*text + 0.4*vector.
/// Alinhado à ARQUITETURA seção 16 e IA_E_MATCHING seção 7.
/// </summary>
public sealed class SearchRepository(HireBridgeDbContext db) : ISearchRepository
{
    public async Task<IReadOnlyList<JobSearchHit>> SearchJobsAsync(JobSearchFilters filters, float[]? queryEmbedding, CancellationToken ct = default)
    {
        // Monta SQL raw para usar ts_rank + embedding (pgvector) com fallback textual.
        // Remove NUL (0x00): PostgreSQL rejeita o byte em colunas text (erro 22021).
        var q = CleanText(filters.Q) ?? "";
        var city = CleanText(filters.City);
        var hasQ = !string.IsNullOrWhiteSpace(q);
        var hasVector = queryEmbedding is not null;

        var sql = new List<string>
        {
            @"SELECT j.id, j.company_id, j.title, j.slug, c.trade_name, c.slug,
                     c.logo_url, j.work_model, j.contract_type,
                     (SELECT city FROM job.job_locations l WHERE l.job_id = j.id ORDER BY is_primary DESC LIMIT 1) AS city,
                     (SELECT state FROM job.job_locations l WHERE l.job_id = j.id ORDER BY is_primary DESC LIMIT 1) AS state,
                     j.salary_min_cents, j.salary_max_cents, j.salary_visible, j.published_at,
                     CASE WHEN @hasQ THEN ts_rank(j.search_vector, websearch_to_tsquery('portuguese', @q)) ELSE 0 END AS text_rank",
            hasVector ? ", 1 - (j.embedding <=> @embedding::vector) AS vector_score" : ", NULL::double precision AS vector_score"
        };
        sql.Add("FROM job.jobs j JOIN company.companies c ON c.id = j.company_id");
        sql.Add("WHERE j.status = 'Published' AND j.deleted_at IS NULL AND j.visibility = 'Public'");
        if (hasQ) sql.Add("AND j.search_vector @@ websearch_to_tsquery('portuguese', @q)");
        if (!string.IsNullOrWhiteSpace(filters.WorkModel)) sql.Add("AND j.work_model = @workModel");
        if (!string.IsNullOrWhiteSpace(filters.ContractType)) sql.Add("AND j.contract_type = @contractType");
        if (filters.SalaryMin.HasValue) sql.Add("AND j.salary_max_cents >= @salaryMinCents");
        if (filters.IsPcd == true) sql.Add("AND j.is_pcd = true");
        if (!string.IsNullOrWhiteSpace(city)) sql.Add("AND EXISTS (SELECT 1 FROM job.job_locations l WHERE l.job_id = j.id AND l.city ILIKE @city)");

        sql.Add("ORDER BY (CASE WHEN @hasQ THEN ts_rank(j.search_vector, websearch_to_tsquery('portuguese', @q)) ELSE 0 END " +
                (hasVector ? "+ 0.4 * (1 - (j.embedding <=> @embedding::vector))" : "") +
                ") DESC, j.published_at DESC");
        var safePage = Math.Clamp(filters.Page, 1, 10_000);
        var safePageSize = Math.Clamp(filters.PageSize, 1, 100);
        var offset = (long)(safePage - 1) * safePageSize;
        sql.Add($"LIMIT {safePageSize} OFFSET {offset}");

        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        using var cmd = conn.CreateCommand();
        cmd.CommandText = string.Join("\n", sql);

        AddParam(cmd, "@q", q);
        AddParam(cmd, "@hasQ", hasQ);
        if (hasVector) AddParam(cmd, "@embedding", "[" + string.Join(",", queryEmbedding!) + "]");
        if (!string.IsNullOrWhiteSpace(filters.WorkModel)) AddParam(cmd, "@workModel", filters.WorkModel);
        if (!string.IsNullOrWhiteSpace(filters.ContractType)) AddParam(cmd, "@contractType", filters.ContractType);
        if (filters.SalaryMin.HasValue) AddParam(cmd, "@salaryMinCents", filters.SalaryMin.Value * 100);
        if (!string.IsNullOrWhiteSpace(city)) AddParam(cmd, "@city", $"%{city}%");

        var hits = new List<JobSearchHit>();
        using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            hits.Add(new JobSearchHit(
                reader.GetGuid(0), reader.GetGuid(1), reader.GetString(2), reader.GetString(3),
                reader.GetString(4), reader.GetString(5), reader.IsDBNull(6) ? null : reader.GetString(6),
                reader.GetString(7), reader.GetString(8),
                reader.IsDBNull(9) ? null : reader.GetString(9), reader.IsDBNull(10) ? null : reader.GetString(10),
                reader.IsDBNull(11) ? null : reader.GetInt32(11), reader.IsDBNull(12) ? null : reader.GetInt32(12),
                reader.GetBoolean(13), reader.IsDBNull(14) ? null : reader.GetDateTime(14),
                reader.GetDouble(15), reader.IsDBNull(16) ? null : reader.GetDouble(16)));
        }
        return hits;
    }

    public async Task<IReadOnlyList<CandidateSearchHit>> SearchCandidatesAsync(CandidateSearchFilters filters, float[]? queryEmbedding, CancellationToken ct = default)
    {
        // Busca de talentos (empresas): filtra por skills/cidade/anos; visibilidade compatível (public/applied_only).
        // Simplificado: retorna candidatos com perfil público e skills matching.
        var q = CleanText(filters.Q);
        var city = CleanText(filters.City);
        var sql = new List<string>
        {
            @"SELECT p.user_id, p.headline, p.city, p.state, p.desired_role, p.availability,
                     CASE WHEN @hasQ THEN ts_rank(p.search_vector, websearch_to_tsquery('portuguese', @q)) ELSE 0 END AS text_rank",
            queryEmbedding is not null ? ", 1 - (p.embedding <=> @embedding::vector) AS vector_score" : ", NULL::double precision AS vector_score"
        };
        sql.Add("FROM candidate.candidate_profiles p");
        sql.Add("WHERE p.visibility = 'Public' AND p.deleted_at IS NULL");
        if (!string.IsNullOrWhiteSpace(q)) sql.Add("AND p.search_vector @@ websearch_to_tsquery('portuguese', @q)");
        if (!string.IsNullOrWhiteSpace(city)) sql.Add("AND p.city ILIKE @city");
        if (filters.MinYears.HasValue) sql.Add("AND EXISTS (SELECT 1 FROM candidate.candidate_skills cs WHERE cs.user_id = p.user_id AND cs.years_experience >= @minYears)");
        sql.Add("ORDER BY text_rank DESC LIMIT @limit");

        var conn = db.Database.GetDbConnection();
        await conn.OpenAsync(ct);
        using var cmd = conn.CreateCommand();
        cmd.CommandText = string.Join("\n", sql);
        AddParam(cmd, "@q", q ?? "");
        AddParam(cmd, "@hasQ", !string.IsNullOrWhiteSpace(q));
        if (queryEmbedding is not null) AddParam(cmd, "@embedding", "[" + string.Join(",", queryEmbedding) + "]");
        if (!string.IsNullOrWhiteSpace(city)) AddParam(cmd, "@city", $"%{city}%");
        if (filters.MinYears.HasValue) AddParam(cmd, "@minYears", filters.MinYears.Value);
        AddParam(cmd, "@limit", Math.Clamp(filters.PageSize, 1, 100));

        var hits = new List<CandidateSearchHit>();
        using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            hits.Add(new CandidateSearchHit(
                reader.GetGuid(0), reader.IsDBNull(1) ? null : reader.GetString(1),
                reader.IsDBNull(2) ? null : reader.GetString(2), reader.IsDBNull(3) ? null : reader.GetString(3),
                [], reader.IsDBNull(4) ? null : reader.GetString(4), reader.IsDBNull(5) ? null : reader.GetString(5),
                reader.GetDouble(6), reader.IsDBNull(7) ? null : reader.GetDouble(7)));
        }
        return hits;
    }

    /// <summary>Remove bytes nulos (0x00), rejeitados pelo PostgreSQL em colunas text (erro 22021).</summary>
    private static string? CleanText(string? value) => value?.Replace("\0", string.Empty).Trim();

    private static void AddParam(System.Data.Common.DbCommand cmd, string name, object value)
    {
        var p = cmd.CreateParameter();
        p.ParameterName = name;
        p.Value = value ?? DBNull.Value;
        cmd.Parameters.Add(p);
    }
}
