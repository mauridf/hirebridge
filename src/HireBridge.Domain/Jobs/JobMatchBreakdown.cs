namespace HireBridge.Domain.Jobs;

/// <summary>
/// Breakdown do match (armazenado em Application.MatchBreakdownJson).
/// Alinhado à IA_E_MATCHING seção 5.12.
/// </summary>
public sealed record JobMatchBreakdown(
    int Score,
    string Summary,
    MatchDimension Skills,
    MatchDimension Experience,
    MatchDimension Education,
    MatchDimension Location,
    MatchDimension Salary,
    MatchDimension Languages,
    MatchBonus Bonus,
    bool HardFiltersPassed,
    IReadOnlyList<string> HardFilterDetails,
    IReadOnlyList<string> Highlights,
    IReadOnlyList<string> Gaps,
    string Recommendation);

public sealed record MatchDimension(int Score, int Weight, string Status, IReadOnlyList<string> Evidence, IReadOnlyList<string> Gaps);

public sealed record MatchBonus(int Points, IReadOnlyList<string> Reasons);
