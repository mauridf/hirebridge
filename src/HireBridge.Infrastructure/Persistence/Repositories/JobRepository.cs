using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Jobs;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class JobRepository(HireBridgeDbContext db) : IJobRepository
{
    public Task<Job?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.Jobs.FirstOrDefaultAsync(j => j.Id == id && j.DeletedAt == null, ct);

    public Task<Job?> GetByIdWithDetailsAsync(Guid id, CancellationToken ct = default)
        => db.Jobs.FirstOrDefaultAsync(j => j.Id == id && j.DeletedAt == null, ct);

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
}
