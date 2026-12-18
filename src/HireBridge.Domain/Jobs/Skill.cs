using HireBridge.Domain.Common;

namespace HireBridge.Domain.Jobs;

/// <summary>
/// Skill global (catálogo). Alinhado a job.skills (MODELAGEM_BANCO seção 5.3).
/// </summary>
public sealed class Skill : Entity
{
    public string Name { get; private set; } = default!;
    public string Slug { get; private set; } = default!;
    public string? Category { get; private set; }
    public string[] Aliases { get; private set; } = [];
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private Skill() { }

    public static Skill Create(string name, string? category = null, string[]? aliases = null)
    {
        var slug = Slugify(name);
        return new Skill
        {
            Name = name.Trim(),
            Slug = slug,
            Category = category,
            Aliases = aliases ?? []
        };
    }

    private static string Slugify(string value)
    {
        var normalized = value.Normalize(System.Text.NormalizationForm.FormD);
        var chars = normalized.Where(c =>
            System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c) != System.Globalization.UnicodeCategory.NonSpacingMark).ToArray();
        var slug = new string(chars).ToLowerInvariant();
        return System.Text.RegularExpressions.Regex.Replace(slug, "[^a-z0-9]+", "-").Trim('-');
    }
}
