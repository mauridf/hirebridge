namespace HireBridge.Application.Candidates.Common;

/// <summary>
/// Calcula a completude do perfil (0–100) e sugere o próximo passo.
/// Regra: perfil mínimo de 40% permite candidatura (ADR-P02).
/// </summary>
public static class CompletenessCalculator
{
    public static short Calculate(
        bool hasHeadline,
        bool hasSummary,
        bool hasLocation,
        bool hasExperience,
        bool hasEducation,
        bool hasSkills,
        bool hasLanguages,
        bool hasPreferences)
    {
        var score = 0;
        if (hasHeadline) score += 10;
        if (hasSummary) score += 15;
        if (hasLocation) score += 15;
        if (hasExperience) score += 20;
        if (hasEducation) score += 15;
        if (hasSkills) score += 15;
        if (hasLanguages) score += 5;
        if (hasPreferences) score += 5;
        return (short)Math.Clamp(score, 0, 100);
    }
}
