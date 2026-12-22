using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Domain.Candidates;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class CandidateProfileRepository(HireBridgeDbContext db) : ICandidateProfileRepository
{
    public Task<CandidateProfile?> GetByUserIdAsync(Guid userId, CancellationToken ct = default)
        => db.CandidateProfiles.FirstOrDefaultAsync(p => p.UserId == userId && p.DeletedAt == null, ct);

    public async Task AddAsync(CandidateProfile profile, CancellationToken ct = default)
        => await db.CandidateProfiles.AddAsync(profile, ct);

    public async Task<IReadOnlyList<CandidateProfile>> ListPublicAsync(CancellationToken ct = default)
    => await db.CandidateProfiles
        .Where(p => p.Visibility == Domain.Candidates.Enums.CandidateVisibility.Public && p.DeletedAt == null)
        .OrderByDescending(p => p.Completeness)
        .Take(200)
        .ToListAsync(ct);

    public async Task<IReadOnlyList<CandidateProfile>> ListByUserIdsAsync(IEnumerable<Guid> userIds, CancellationToken ct = default)
    {
        var ids = userIds.Distinct().ToList();
        return await db.CandidateProfiles.Where(p => ids.Contains(p.UserId)).ToListAsync(ct);
    }
}

public sealed class CandidateExperienceRepository(HireBridgeDbContext db) : ICandidateExperienceRepository
{
    public async Task<IReadOnlyList<CandidateExperience>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.CandidateExperiences.Where(e => e.UserId == userId).OrderBy(e => e.SortOrder).ThenByDescending(e => e.StartDate).ToListAsync(ct);

    public Task<CandidateExperience?> GetByIdAsync(Guid id, Guid userId, CancellationToken ct = default)
        => db.CandidateExperiences.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId, ct);

    public async Task AddAsync(CandidateExperience exp, CancellationToken ct = default)
        => await db.CandidateExperiences.AddAsync(exp, ct);

    public void Remove(CandidateExperience exp) => db.CandidateExperiences.Remove(exp);
}

public sealed class CandidateEducationRepository(HireBridgeDbContext db) : ICandidateEducationRepository
{
    public async Task<IReadOnlyList<CandidateEducation>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.CandidateEducations.Where(e => e.UserId == userId).OrderByDescending(e => e.EndYear).ToListAsync(ct);

    public Task<CandidateEducation?> GetByIdAsync(Guid id, Guid userId, CancellationToken ct = default)
        => db.CandidateEducations.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId, ct);

    public async Task AddAsync(CandidateEducation edu, CancellationToken ct = default)
        => await db.CandidateEducations.AddAsync(edu, ct);

    public void Remove(CandidateEducation edu) => db.CandidateEducations.Remove(edu);
}

public sealed class CandidateSkillRepository(HireBridgeDbContext db) : ICandidateSkillRepository
{
    public async Task<IReadOnlyList<CandidateSkill>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.CandidateSkills.Where(s => s.UserId == userId).ToListAsync(ct);

    public async Task AddAsync(CandidateSkill skill, CancellationToken ct = default)
        => await db.CandidateSkills.AddAsync(skill, ct);

    public void Remove(CandidateSkill skill) => db.CandidateSkills.Remove(skill);
    public void RemoveRange(IEnumerable<CandidateSkill> skills) => db.CandidateSkills.RemoveRange(skills);
}

public sealed class CandidateLanguageRepository(HireBridgeDbContext db) : ICandidateLanguageRepository
{
    public async Task<IReadOnlyList<CandidateLanguage>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.CandidateLanguages.Where(l => l.UserId == userId).ToListAsync(ct);

    public async Task AddAsync(CandidateLanguage lang, CancellationToken ct = default)
        => await db.CandidateLanguages.AddAsync(lang, ct);

    public void RemoveRange(IEnumerable<CandidateLanguage> langs) => db.CandidateLanguages.RemoveRange(langs);
}

public sealed class CandidateCertificationRepository(HireBridgeDbContext db) : ICandidateCertificationRepository
{
    public async Task<IReadOnlyList<CandidateCertification>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.CandidateCertifications.Where(c => c.UserId == userId).OrderByDescending(c => c.IssueDate).ToListAsync(ct);

    public async Task AddAsync(CandidateCertification cert, CancellationToken ct = default)
        => await db.CandidateCertifications.AddAsync(cert, ct);

    public void Remove(CandidateCertification cert) => db.CandidateCertifications.Remove(cert);
}

public sealed class CandidateProjectRepository(HireBridgeDbContext db) : ICandidateProjectRepository
{
    public async Task<IReadOnlyList<CandidateProject>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.CandidateProjects.Where(p => p.UserId == userId).OrderByDescending(p => p.StartDate).ToListAsync(ct);

    public async Task AddAsync(CandidateProject proj, CancellationToken ct = default)
        => await db.CandidateProjects.AddAsync(proj, ct);

    public void Remove(CandidateProject proj) => db.CandidateProjects.Remove(proj);
}

public sealed class CandidatePreferenceRepository(HireBridgeDbContext db) : ICandidatePreferenceRepository
{
    public Task<CandidatePreference?> GetByUserIdAsync(Guid userId, CancellationToken ct = default)
        => db.CandidatePreferences.FirstOrDefaultAsync(p => p.UserId == userId, ct);

    public async Task AddAsync(CandidatePreference pref, CancellationToken ct = default)
        => await db.CandidatePreferences.AddAsync(pref, ct);
}

public sealed class CandidateDocumentRepository(HireBridgeDbContext db) : ICandidateDocumentRepository
{
    public async Task<IReadOnlyList<CandidateDocument>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.CandidateDocuments.Where(d => d.UserId == userId).OrderByDescending(d => d.CreatedAt).ToListAsync(ct);

    public async Task AddAsync(CandidateDocument doc, CancellationToken ct = default)
        => await db.CandidateDocuments.AddAsync(doc, ct);
}

public sealed class CandidateResumeRepository(HireBridgeDbContext db) : ICandidateResumeRepository
{
    public async Task<IReadOnlyList<CandidateResume>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.CandidateResumes.Where(r => r.UserId == userId).OrderByDescending(r => r.UpdatedAt).ToListAsync(ct);

    public Task<CandidateResume?> GetByIdAsync(Guid id, Guid userId, CancellationToken ct = default)
        => db.CandidateResumes.FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId, ct);

    public async Task AddAsync(CandidateResume resume, CancellationToken ct = default)
        => await db.CandidateResumes.AddAsync(resume, ct);

    public void Remove(CandidateResume resume) => db.CandidateResumes.Remove(resume);
}
