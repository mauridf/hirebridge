using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Application.Resumes.Common;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Resumes.Commands.TailorResume;

public sealed record TailorResumeCommand(Guid UserId, Guid ResumeId, Guid JobId) : IRequest<Result<TailorResumeResponse>>;

public sealed record TailorResumeResponse(
    string OriginalJson, string SuggestedJson, List<TailorDiff> Diffs, List<string> Gaps);

public sealed record TailorDiff(string Section, string Change, string? Reason);

public sealed class TailorResumeHandler(
    ICandidateResumeRepository resumes,
    IJobRepository jobs,
    ISkillRepository skills)
    : IRequestHandler<TailorResumeCommand, Result<TailorResumeResponse>>
{
    public async Task<Result<TailorResumeResponse>> Handle(TailorResumeCommand cmd, CancellationToken ct)
    {
        var resume = await resumes.GetByIdAsync(cmd.ResumeId, cmd.UserId, ct);
        if (resume is null) return Result.Failure<TailorResumeResponse>(Error.NotFound());

        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure<TailorResumeResponse>(Error.NotFound());

        var original = ResumeContent.FromJson(resume.ContentJson);
        var suggested = ResumeContent.FromJson(resume.ContentJson);
        var diffs = new List<TailorDiff>();
        var gaps = new List<string>();

        // 1. Destacar skills da vaga que o candidato já tem no perfil (sem inventar)
        var candidateSkillNames = original.Skills.Select(s => s.Name.ToLowerInvariant()).ToHashSet();
        var jobSkillNames = new List<string>();
        foreach (var js in job.Skills)
        {
            var skill = await skills.GetByIdAsync(js.SkillId, ct);
            if (skill is null) continue;
            jobSkillNames.Add(skill.Name);
            if (!candidateSkillNames.Contains(skill.Name.ToLowerInvariant()))
                gaps.Add(skill.Name);
        }

        // 2. Reordenar skills: primeiro as da vaga (que o candidato já tem)
        var prioritized = suggested.Skills
            .OrderByDescending(s => jobSkillNames.Any(k => k.Equals(s.Name, StringComparison.OrdinalIgnoreCase)))
            .ToList();
        if (!prioritized.Select(s => s.Name).SequenceEqual(suggested.Skills.Select(s => s.Name)))
        {
            suggested.Skills = prioritized;
            diffs.Add(new TailorDiff("skills", "Reordenei as skills para destacar as exigidas pela vaga.", "Melhora o match ATS sem inventar dados."));
        }

        // 3. Sempre: não inventa experiência, formação, certificação ou skill.
        return Result.Success(new TailorResumeResponse(original.ToJson(), suggested.ToJson(), diffs, gaps));
    }
}
