using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Commands.SetSkillsAndLanguages;

public sealed record SkillInput(Guid SkillId, SkillLevel Level, decimal? YearsExperience, string? Evidence);
public sealed record SetSkillsCommand(Guid UserId, List<SkillInput> Skills) : IRequest<Result>;

public sealed class SetSkillsHandler(
    ICandidateSkillRepository skills,
    IUnitOfWork uow)
    : IRequestHandler<SetSkillsCommand, Result>
{
    public async Task<Result> Handle(SetSkillsCommand cmd, CancellationToken ct)
    {
        var existing = await skills.ListByUserAsync(cmd.UserId, ct);
        skills.RemoveRange(existing);
        foreach (var s in cmd.Skills)
            await skills.AddAsync(CandidateSkill.Create(cmd.UserId, s.SkillId, s.Level, s.YearsExperience, s.Evidence), ct);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

public sealed record LanguageInput(string Language, LanguageProficiency Proficiency);
public sealed record SetLanguagesCommand(Guid UserId, List<LanguageInput> Languages) : IRequest<Result>;

public sealed class SetLanguagesHandler(ICandidateLanguageRepository languages, IUnitOfWork uow)
    : IRequestHandler<SetLanguagesCommand, Result>
{
    public async Task<Result> Handle(SetLanguagesCommand cmd, CancellationToken ct)
    {
        var existing = await languages.ListByUserAsync(cmd.UserId, ct);
        languages.RemoveRange(existing);
        foreach (var l in cmd.Languages)
            await languages.AddAsync(CandidateLanguage.Create(cmd.UserId, l.Language, l.Proficiency), ct);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
