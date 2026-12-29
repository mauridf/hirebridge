using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Application.Jobs.Queries;
using HireBridge.Domain.Jobs;
using HireBridge.Domain.Jobs.Enums;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class JobRepository(HireBridgeDbContext db) : IJobRepository
{
    public Task<Job?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.Jobs.FirstOrDefaultAsync(j => j.Id == id && j.DeletedAt == null, ct);

    public Task<Job?> GetByIdWithDetailsAsync(Guid id, CancellationToken ct = default)
        => db.Jobs
            .Include(j => j.Locations)
            .Include(j => j.Skills)
            .Include(j => j.Benefits)
            .Include(j => j.ScreeningQuestions)
            .Include(j => j.Stages)
            .FirstOrDefaultAsync(j => j.Id == id && j.DeletedAt == null, ct);

    public Task<bool> SlugExistsAsync(Guid companyId, string slug, CancellationToken ct = default)
        => db.Jobs.AnyAsync(j => j.CompanyId == companyId && j.Slug == slug.ToLowerInvariant(), ct);

    public async Task AddAsync(Job job, CancellationToken ct = default)
        => await db.Jobs.AddAsync(job, ct);

    public async Task<IReadOnlyList<Job>> ListByCompanyAsync(
        Guid companyId, string? status, string? q, int page, int pageSize, string sort, CancellationToken ct = default)
    {
        var query = db.Jobs.Where(j => j.CompanyId == companyId && j.DeletedAt == null);

        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(j => j.Status.ToString() == status);

        if (!string.IsNullOrWhiteSpace(q))
            query = query.Where(j => EF.Functions.ILike(j.Title, $"%{q}%"));

        var propertyName = ToPascal(sort.StartsWith("-") ? sort[1..] : sort);
        query = sort.StartsWith("-")
            ? query.OrderByDescending(j => EF.Property<object>(j, propertyName))
            : query.OrderBy(j => EF.Property<object>(j, propertyName));

        return await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
    }

    public Task<int> CountByCompanyAsync(Guid companyId, string? status, string? q, CancellationToken ct = default)
    {
        var query = db.Jobs.Where(j => j.CompanyId == companyId && j.DeletedAt == null);
        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(j => j.Status.ToString() == status);
        if (!string.IsNullOrWhiteSpace(q))
            query = query.Where(j => EF.Functions.ILike(j.Title, $"%{q}%"));
        return query.CountAsync(ct);
    }

    private static string ToPascal(string s) => string.IsNullOrEmpty(s) ? s : char.ToUpperInvariant(s[0]) + s[1..];

    public async Task<IReadOnlyList<Job>> ListPublishedByCompanyAsync(Guid companyId, CancellationToken ct = default)
        => await db.Jobs
            .Where(j => j.CompanyId == companyId && j.Status == JobStatus.Published && j.DeletedAt == null)
            .OrderByDescending(j => j.PublishedAt)
            .Take(50)
            .ToListAsync(ct);

    public async Task<PagedPublicJobs> SearchPublicAsync(PublicJobFilters filters, CancellationToken ct = default)
    {
        var query = db.Jobs.Where(j => j.Status == JobStatus.Published && j.DeletedAt == null && j.Visibility == JobVisibility.Public);

        if (!string.IsNullOrWhiteSpace(filters.Q))
            query = query.Where(j => EF.Functions.ILike(j.Title, $"%{filters.Q}%") || EF.Functions.ILike(j.Description, $"%{filters.Q}%"));

        if (!string.IsNullOrWhiteSpace(filters.WorkModel) && Enum.TryParse<WorkModel>(filters.WorkModel, true, out var wm))
            query = query.Where(j => j.WorkModel == wm);

        if (!string.IsNullOrWhiteSpace(filters.ContractType) && Enum.TryParse<ContractType>(filters.ContractType, true, out var ctType))
            query = query.Where(j => j.ContractType == ctType);

        if (filters.IsPcd == true)
            query = query.Where(j => j.IsPcd);

        if (filters.SalaryMin.HasValue)
            query = query.Where(j => j.SalaryMaxCents >= filters.SalaryMin.Value * 100);

        if (!string.IsNullOrWhiteSpace(filters.City))
            query = query.Where(j => j.Locations.Any(l => EF.Functions.ILike(l.City!, $"%{filters.City}%")));

        var total = await query.CountAsync(ct);

        query = filters.Sort switch
        {
            "recent" => query.OrderByDescending(j => j.PublishedAt),
            "salary" => query.OrderByDescending(j => j.SalaryMaxCents ?? 0),
            _ => query.OrderByDescending(j => j.PublishedAt)
        };

        var items = await query.Skip((filters.Page - 1) * filters.PageSize).Take(filters.PageSize).ToListAsync(ct);
        return new PagedPublicJobs(items, filters.Page, filters.PageSize, total);
    }

    public Task<Job?> GetBySlugAsync(string slug, CancellationToken ct = default)
    => db.Jobs.FirstOrDefaultAsync(j => j.Slug == slug.ToLowerInvariant() && j.Status == JobStatus.Published && j.DeletedAt == null, ct);

    public async Task<IReadOnlyList<HireBridge.Domain.Jobs.Job>> ListPublishedAllAsync(CancellationToken ct = default)
    => await db.Jobs
        .Where(j => j.Status == Domain.Jobs.Enums.JobStatus.Published && j.DeletedAt == null && j.Visibility == Domain.Jobs.Enums.JobVisibility.Public)
        .OrderByDescending(j => j.PublishedAt)
        .Take(200)
        .ToListAsync(ct);
}
