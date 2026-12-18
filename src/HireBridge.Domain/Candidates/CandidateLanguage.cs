using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Candidates;

public sealed class CandidateLanguage : Entity
{
    public Guid UserId { get; private set; }
    public string Language { get; private set; } = default!;
    public LanguageProficiency Proficiency { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private CandidateLanguage() { }

    public static CandidateLanguage Create(Guid userId, string language, LanguageProficiency proficiency)
        => new() { UserId = userId, Language = language.Trim(), Proficiency = proficiency };
}
