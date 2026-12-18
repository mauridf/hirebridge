namespace HireBridge.Application.Resumes.Common;

/// <summary>
/// Templates ATS-safe. Alinhado à IA_E_MATCHING seção 6.7.
/// </summary>
public static class ResumeTemplates
{
    public static readonly IReadOnlyList<ResumeTemplateInfo> All =
    [
        new("classic", "Clássico ATS", "Coluna única, máxima legibilidade em qualquer leitor automático."),
        new("compact", "Compacto", "Ideal para júnior/1 página. Resumo, formação, experiência, skills."),
        new("tech", "Moderno Tech", "Destaca stack técnica e links de GitHub/portfólio no topo."),
        new("executive", "Executivo Enxuto", "Visual sóbrio focado em resultados e cargos de liderança."),
        new("first_job", "Primeiro Emprego", "Para estágio/aprendiz. Objetivo, formação, projetos, skills, idiomas.")
    ];

    public static bool IsValid(string template) => All.Any(t => t.Id == template);

    public static string Normalize(string? template)
        => !string.IsNullOrWhiteSpace(template) && IsValid(template) ? template : "classic";
}

public sealed record ResumeTemplateInfo(string Id, string Name, string Description);
