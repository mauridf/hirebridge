using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Application.Matching.Common;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Matching.Queries;

public sealed record GetCandidateMatchesQuery(Guid UserId) : IRequest<Result<IReadOnlyList<CandidateJobMatch>>>;

public sealed record CandidateJobMatch(Guid JobId, string JobTitle, string CompanyName, string CompanySlug,
    int Score, MatchBreakdown Breakdown);

public sealed class GetCandidateMatchesHandler(
    IJobRepository jobs,
    ICandidateProfileRepository profiles,
    ICandidateExperienceRepository experiences,
    ICandidateEducationRepository educations,
    ICandidateSkillRepository skills,
    ICandidateLanguageRepository languages,
    ISkillRepository skillCatalog)
    : IRequestHandler<GetCandidateMatchesQuery, Result<IReadOnlyList<CandidateJobMatch>>>
{
    public async Task<Result<IReadOnlyList<CandidateJobMatch>>> Handle(GetCandidateMatchesQuery query, CancellationToken ct)
    {
        var cand = await profiles.GetByUserIdAsync(query.UserId, ct);
        if (cand is null) return Result.Success<IReadOnlyList<CandidateJobMatch>>([]);

        var candSkills = await skills.ListByUserAsync(query.UserId, ct);
        var candLangs = await languages.ListByUserAsync(query.UserId, ct);
        var candExps = await experiences.ListByUserAsync(query.UserId, ct);
        var candEdus = await educations.ListByUserAsync(query.UserId, ct);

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
            candExps.Select(e => new CandidateExperienceInput(e.Title, e.CompanyName, e.Description, 12, e.IsCurrent)).ToList(),
            candEdus.Select(e => new CandidateEducationInput(e.Level, e.Status.ToString().ToLowerInvariant())).ToList(),
            cand.Completeness, false, cand.Availability == Domain.Candidates.Enums.Availability.Immediate);

        var publishedJobs = await jobs.ListPublishedAllAsync(ct);
        var results = new List<CandidateJobMatch>();

        foreach (var job in publishedJobs)
        {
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

            var result = MatchScoreCalculator.Calculate(new MatchInput(jobInput, candInput));
            results.Add(new CandidateJobMatch(job.Id, job.Title, "Empresa", "", result.Score, result.Breakdown));
        }

        return Result.Success<IReadOnlyList<CandidateJobMatch>>(results.OrderByDescending(r => r.Score).Take(50).ToList());
    }
}
