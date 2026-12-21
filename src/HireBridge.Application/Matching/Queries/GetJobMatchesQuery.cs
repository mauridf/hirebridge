using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Application.Matching.Common;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Matching.Queries;

public sealed record GetJobMatchesQuery(Guid UserId, Guid JobId) : IRequest<Result<IReadOnlyList<JobMatchCandidate>>>;

public sealed record JobMatchCandidate(
    Guid CandidateId, string CandidateName, string? Headline,
    int Score, bool HardFiltersPassed, MatchBreakdown Breakdown);

public sealed class GetJobMatchesHandler(
    IJobRepository jobs,
    ICandidateProfileRepository profiles,
    ICandidateExperienceRepository experiences,
    ICandidateEducationRepository educations,
    ICandidateSkillRepository skills,
    ICandidateLanguageRepository languages,
    ISkillRepository skillCatalog,
    IMembershipService memberships)
    : IRequestHandler<GetJobMatchesQuery, Result<IReadOnlyList<JobMatchCandidate>>>
{
    public async Task<Result<IReadOnlyList<JobMatchCandidate>>> Handle(GetJobMatchesQuery query, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(query.JobId, ct);
        if (job is null) return Result.Failure<IReadOnlyList<JobMatchCandidate>>(Error.NotFound());
        await memberships.EnsureRoleAsync(query.UserId, job.CompanyId, CompanyRole.Viewer, ct);

        // Busca candidatos que já se candidataram à vaga (via applications) — simplificado.
        // Em produção, a busca de talentos traria candidatos públicos.
        var jobSkills = new List<JobSkillInput>();
        foreach (var js in job.Skills)
        {
            var sk = await skillCatalog.GetByIdAsync(js.SkillId, ct);
            if (sk is not null)
                jobSkills.Add(new JobSkillInput(sk.Id, sk.Name, js.IsRequired, js.Weight, js.MinYears, js.Level));
        }

        var jobInput = new JobMatchInput(
            job.Id, job.Title, job.Area, job.Seniority.ToString().ToLowerInvariant(),
            job.EducationLevel.ToString().ToLowerInvariant(), job.WorkModel.ToString().ToLowerInvariant(),
            job.ContractType.ToString().ToLowerInvariant(), job.SalaryMinCents, job.SalaryMaxCents,
            job.SalaryVisible, job.IsPcd, job.Locations.FirstOrDefault()?.City, job.Locations.FirstOrDefault()?.State,
            job.Locations.FirstOrDefault()?.Latitude, job.Locations.FirstOrDefault()?.Longitude,
            job.Locations.FirstOrDefault()?.IsRemoteAnywhere ?? false, jobSkills, [], null);

        // Lista de candidatos (simplificado: todos os perfis com completeness >= 40)
        // Em produção, filtrar por visibilidade e skills.
        var candidates = await profiles.ListPublicAsync(ct);
        var results = new List<JobMatchCandidate>();

        foreach (var cand in candidates)
        {
            var candSkills = await skills.ListByUserAsync(cand.UserId, ct);
            var candLangs = await languages.ListByUserAsync(cand.UserId, ct);
            var candExps = await experiences.ListByUserAsync(cand.UserId, ct);
            var candEdus = await educations.ListByUserAsync(cand.UserId, ct);

            var skillInputs = new List<CandidateSkillInput>();
            foreach (var cs in candSkills)
            {
                var sk = await skillCatalog.GetByIdAsync(cs.SkillId, ct);
                skillInputs.Add(new CandidateSkillInput(cs.SkillId, sk?.Name ?? "?", cs.Level.ToString().ToLowerInvariant(), cs.YearsExperience));
            }

            var candInput = new CandidateMatchInput(
                cand.UserId, cand.Headline, cand.DesiredRole, cand.DesiredSeniority, cand.City, cand.State,
                cand.Latitude, cand.Longitude, cand.WillingToRelocate, cand.DesiredSalaryCents, cand.IsPcd,
                skillInputs,
                candLangs.Select(l => new CandidateLanguageInput(l.Language, l.Proficiency.ToString().ToLowerInvariant())).ToList(),
                candExps.Select(e => new CandidateExperienceInput(e.Title, e.CompanyName, e.Description,
                    (e.IsCurrent ? DateTime.UtcNow.Year - e.StartDate.Year : (e.EndDate?.Year ?? DateTime.UtcNow.Year) - e.StartDate.Year) * 12,
                    e.IsCurrent)).ToList(),
                candEdus.Select(e => new CandidateEducationInput(e.Level, e.Status.ToString().ToLowerInvariant())).ToList(),
                cand.Completeness, false, cand.Availability == Domain.Candidates.Enums.Availability.Immediate);

            var result = MatchScoreCalculator.Calculate(new MatchInput(jobInput, candInput));
            results.Add(new JobMatchCandidate(cand.UserId, "Candidato", cand.Headline, result.Score, result.HardFiltersPassed, result.Breakdown));
        }

        return Result.Success<IReadOnlyList<JobMatchCandidate>>(results.OrderByDescending(r => r.Score).ToList());
    }
}
