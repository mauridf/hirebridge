using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Candidates.Common;
using HireBridge.Application.Common;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Commands.RecalculateCompleteness;

public sealed record RecalculateCompletenessCommand(Guid UserId) : IRequest<Result<short>>;

public sealed class RecalculateCompletenessHandler(
    ICandidateProfileRepository profiles,
    ICandidateExperienceRepository experiences,
    ICandidateEducationRepository educations,
    ICandidateSkillRepository skills,
    ICandidateLanguageRepository languages,
    ICandidatePreferenceRepository prefs,
    IUnitOfWork uow)
    : IRequestHandler<RecalculateCompletenessCommand, Result<short>>
{
    public async Task<Result<short>> Handle(RecalculateCompletenessCommand cmd, CancellationToken ct)
    {
        var profile = await profiles.GetByUserIdAsync(cmd.UserId, ct);
        if (profile is null) return Result.Failure<short>(Error.NotFound());

        var exps = await experiences.ListByUserAsync(cmd.UserId, ct);
        var edus = await educations.ListByUserAsync(cmd.UserId, ct);
        var skillList = await skills.ListByUserAsync(cmd.UserId, ct);
        var langs = await languages.ListByUserAsync(cmd.UserId, ct);
        var pref = await prefs.GetByUserIdAsync(cmd.UserId, ct);

        var score = CompletenessCalculator.Calculate(
            hasHeadline: !string.IsNullOrWhiteSpace(profile.Headline),
            hasSummary: !string.IsNullOrWhiteSpace(profile.Summary),
            hasLocation: !string.IsNullOrWhiteSpace(profile.City) && !string.IsNullOrWhiteSpace(profile.State),
            hasExperience: exps.Count > 0,
            hasEducation: edus.Count > 0,
            hasSkills: skillList.Count > 0,
            hasLanguages: langs.Count > 0,
            hasPreferences: pref is not null);

        profile.SetCompleteness(score);
        await uow.SaveChangesAsync(ct);
        return Result.Success(score);
    }
}
