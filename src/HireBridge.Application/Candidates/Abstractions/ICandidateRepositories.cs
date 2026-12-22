using HireBridge.Domain.Candidates;

namespace HireBridge.Application.Candidates.Abstractions;

public interface ICandidateProfileRepository
{
    Task<CandidateProfile?> GetByUserIdAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(CandidateProfile profile, CancellationToken ct = default);
    Task<IReadOnlyList<CandidateProfile>> ListPublicAsync(CancellationToken ct = default);
    Task<IReadOnlyList<CandidateProfile>> ListByUserIdsAsync(IEnumerable<Guid> userIds, CancellationToken ct = default);
}

public interface ICandidateExperienceRepository
{
    Task<IReadOnlyList<CandidateExperience>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task<CandidateExperience?> GetByIdAsync(Guid id, Guid userId, CancellationToken ct = default);
    Task AddAsync(CandidateExperience exp, CancellationToken ct = default);
    void Remove(CandidateExperience exp);
}

public interface ICandidateEducationRepository
{
    Task<IReadOnlyList<CandidateEducation>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task<CandidateEducation?> GetByIdAsync(Guid id, Guid userId, CancellationToken ct = default);
    Task AddAsync(CandidateEducation edu, CancellationToken ct = default);
    void Remove(CandidateEducation edu);
}

public interface ICandidateSkillRepository
{
    Task<IReadOnlyList<CandidateSkill>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(CandidateSkill skill, CancellationToken ct = default);
    void Remove(CandidateSkill skill);
    void RemoveRange(IEnumerable<CandidateSkill> skills);
}

public interface ICandidateLanguageRepository
{
    Task<IReadOnlyList<CandidateLanguage>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(CandidateLanguage lang, CancellationToken ct = default);
    void RemoveRange(IEnumerable<CandidateLanguage> langs);
}

public interface ICandidateCertificationRepository
{
    Task<IReadOnlyList<CandidateCertification>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(CandidateCertification cert, CancellationToken ct = default);
    void Remove(CandidateCertification cert);
}

public interface ICandidateProjectRepository
{
    Task<IReadOnlyList<CandidateProject>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(CandidateProject proj, CancellationToken ct = default);
    void Remove(CandidateProject proj);
}

public interface ICandidatePreferenceRepository
{
    Task<CandidatePreference?> GetByUserIdAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(CandidatePreference pref, CancellationToken ct = default);
}

public interface ICandidateDocumentRepository
{
    Task<IReadOnlyList<CandidateDocument>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(CandidateDocument doc, CancellationToken ct = default);
}

public interface ICandidateResumeRepository
{
    Task<IReadOnlyList<CandidateResume>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task<CandidateResume?> GetByIdAsync(Guid id, Guid userId, CancellationToken ct = default);
    Task AddAsync(CandidateResume resume, CancellationToken ct = default);
    void Remove(CandidateResume resume);
}
