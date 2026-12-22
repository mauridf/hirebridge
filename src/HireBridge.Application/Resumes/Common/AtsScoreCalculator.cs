using System.Text.RegularExpressions;

namespace HireBridge.Application.Resumes.Common;

/// <summary>
/// Calcula o score ATS (0–100) em 5 dimensões, conforme IA_E_MATCHING seção 6.3:
/// - Parseabilidade (25)
/// - Palavras-chave (25)
/// - Experiência (20)
/// - Formatação (15)
/// - Completude (15)
/// </summary>
public static class AtsScoreCalculator
{
    public sealed record AtsResult(
        int Score,
        string Band,
        AtsDimensions Dimensions,
        List<AtsIssue> Issues,
        List<string> MatchedKeywords,
        List<string> MissingKeywords,
        AtsReadability Readability);

    public sealed record AtsDimensions(
        int Parseability, int Keywords, int Experience, int Formatting, int Completeness);

    public sealed record AtsIssue(string Code, string Severity, string Message, string? Suggestion);

    public sealed record AtsReadability(int Pages, int Words, int Columns, string Font);

    public static AtsResult Calculate(ResumeContent content, IReadOnlyList<JobKeyword>? targetJobKeywords = null)
    {
        var issues = new List<AtsIssue>();

        var parseability = CalculateParseability(content, issues);
        var (keywords, matched, missing) = CalculateKeywords(content, targetJobKeywords, issues);
        var experience = CalculateExperience(content, issues);
        var formatting = CalculateFormatting(content, issues);
        var completeness = CalculateCompleteness(content, issues);

        var total = Math.Clamp(parseability + keywords + experience + formatting + completeness, 0, 100);
        var band = total switch
        {
            >= 85 => "excelente",
            >= 70 => "bom",
            >= 50 => "atencao",
            _ => "critico"
        };

        var words = CountWords(content);
        var pages = Math.Max(1, (int)Math.Ceiling(words / 400.0));

        return new AtsResult(
            total,
            band,
            new AtsDimensions(parseability, keywords, experience, formatting, completeness),
            issues,
            matched,
            missing,
            new AtsReadability(pages, words, 1, "Inter"));
    }

    // --- Parseabilidade (25) ---
    private static int CalculateParseability(ResumeContent content, List<AtsIssue> issues)
    {
        var score = 0;
        var hasContent = HasContent(content);

        // Texto extraível: o PDF gerado por QuestPDF tem texto selecionável (assume 8).
        if (hasContent) score += 8;

        // Headings padrão: tem Summary, Experience, Education, Skills?
        var hasStandardHeadings = !string.IsNullOrWhiteSpace(content.Summary)
            && content.Experiences.Count > 0
            && content.Education.Count > 0
            && content.Skills.Count > 0;
        if (hasStandardHeadings) score += 5;
        else issues.Add(new AtsIssue("MISSING_HEADING", "medium", "Faltam seções padrão (Resumo, Experiência, Formação, Skills).", "Adicione as seções que estiverem vazias."));

        // Contato completo (4)
        var hasContact = !string.IsNullOrWhiteSpace(content.Header.FullName)
            && (!string.IsNullOrWhiteSpace(content.Header.Email) || !string.IsNullOrWhiteSpace(content.Header.Phone));
        if (hasContact) score += 4;
        else issues.Add(new AtsIssue("MISSING_CONTACT", "high", "Contato incompleto (nome + e-mail ou telefone).", "Adicione e-mail e telefone no cabeçalho."));

        // Sem tabelas/imagens (4) — o gerador ATS-safe não usa; assume 4.
        // Ordem lógica (2) e sem cabeçalho/rodapé complexo (2).
        if (hasContent) score += 4 + 2 + 2;

        return Math.Clamp(score, 0, 25);
    }

    // --- Palavras-chave (25) ---
    private static (int Score, List<string> Matched, List<string> Missing) CalculateKeywords(
        ResumeContent content, IReadOnlyList<JobKeyword>? jobKeywords, List<AtsIssue> issues)
    {
        if (jobKeywords is null || jobKeywords.Count == 0)
        {
            // Sem vaga-alvo: pontuação neutra (15/25) e aviso.
            issues.Add(new AtsIssue("NO_TARGET_JOB", "low", "Nenhuma vaga-alvo selecionada.", "Selecione uma vaga-alvo para calcular palavras-chave."));
            return (15, [], []);
        }

        var text = BuildSearchableText(content).ToLowerInvariant();
        var totalWeight = jobKeywords.Sum(k => k.Weight);
        if (totalWeight == 0) return (0, [], []);

        var matchedWeight = 0;
        var matched = new List<string>();
        var missing = new List<string>();

        foreach (var kw in jobKeywords)
        {
            var found = text.Contains(kw.Name.ToLowerInvariant());
            if (!found)
            {
                foreach (var alias in kw.Aliases)
                {
                    if (text.Contains(alias.ToLowerInvariant())) { found = true; break; }
                }
            }

            if (found)
            {
                matchedWeight += kw.Weight;
                matched.Add(kw.Name);
            }
            else
            {
                missing.Add(kw.Name);
            }
        }

        var score = (int)Math.Round(25.0 * matchedWeight / totalWeight);
        score = Math.Clamp(score, 0, 25);

        if (missing.Count > 0)
        {
            issues.Add(new AtsIssue(
                "MISSING_KEYWORD",
                "high",
                $"Faltam palavras-chave da vaga: {string.Join(", ", missing.Take(5))}.",
                "Só adicione palavras-chave se você realmente tiver experiência com elas."));
        }

        // Penalidade por stuffing (> 40% de keywords no texto) — simplificado
        var keywordCount = Regex.Matches(text, string.Join("|", jobKeywords.Select(k => Regex.Escape(k.Name.ToLowerInvariant())))).Count;
        if (keywordCount > 60)
        {
            score = Math.Max(0, score - 5);
            issues.Add(new AtsIssue("KEYWORD_STUFFING", "medium", "Excesso de palavras-chave pode parecer stuffing.", "Distribua as palavras-chave naturalmente entre as seções."));
        }

        return (score, matched, missing);
    }

    // --- Experiência (20) ---
    private static int CalculateExperience(ResumeContent content, List<AtsIssue> issues)
    {
        if (content.Experiences.Count == 0)
        {
            issues.Add(new AtsIssue("NO_EXPERIENCE", "high", "Nenhuma experiência cadastrada.", "Adicione suas experiências profissionais no perfil."));
            return 0;
        }

        var score = 0;

        // Todas com datas (5)
        var allHaveDates = content.Experiences.All(e => !string.IsNullOrWhiteSpace(e.StartDate));
        if (allHaveDates) score += 5;
        else issues.Add(new AtsIssue("MISSING_DATES", "medium", "Alguma experiência sem data de início.", "Preencha as datas de início e término."));

        // Cargos e empresas claros (4)
        var allHaveTitleCompany = content.Experiences.All(e => !string.IsNullOrWhiteSpace(e.Title) && !string.IsNullOrWhiteSpace(e.CompanyName));
        if (allHaveTitleCompany) score += 4;

        // Conquistas quantificadas (5) — detecta números no description/achievements
        var hasMetrics = content.Experiences.Any(e =>
            Regex.IsMatch(e.Description ?? "", @"\d+") ||
            e.Achievements.Any(a => Regex.IsMatch(a, @"\d+")));
        if (hasMetrics) score += 5;
        else issues.Add(new AtsIssue("NO_METRICS", "medium", "Suas conquistas não têm números.", "Ex.: 'reduzi latência em 30%' em vez de 'melhorei performance'."));

        // Verbos de ação (3) — simplificado: detecta verbos comuns no description
        var actionVerbs = new[] { "desenvolv", "implement", "reduz", "lidere", "criei", "constru", "otimiz", "projetei", "gerenciei", "coordenei" };
        var hasActionVerbs = content.Experiences.Any(e =>
            actionVerbs.Any(v => (e.Description ?? "").ToLowerInvariant().Contains(v)));
        if (hasActionVerbs) score += 3;

        // Relevância (3) — placeholder (assume 3 se tem experiência)
        score += 3;

        return Math.Clamp(score, 0, 20);
    }

    // --- Formatação (15) ---
    private static int CalculateFormatting(ResumeContent content, List<AtsIssue> issues)
    {
        if (!HasContent(content)) return 0;

        // Fonte legível (4) — QuestPDF usa Inter 10-12pt
        var score = 4;

        // Margens adequadas (3)
        score += 3;

        // Comprimento 1–2 páginas (3)
        var words = CountWords(content);
        if (words <= 900) score += 3;
        else issues.Add(new AtsIssue("TOO_LONG", "medium", $"Currículo com {words} palavras (acima de 2 páginas).", "Reduza para 1–2 páginas focando no essencial."));

        // Consistência de datas/bullets (3)
        score += 3;

        // Sem elementos gráficos (2)
        score += 2;

        return Math.Clamp(score, 0, 15);
    }

    private static bool HasContent(ResumeContent content)
        => !string.IsNullOrWhiteSpace(content.Summary)
           || !string.IsNullOrWhiteSpace(content.Header.FullName)
           || !string.IsNullOrWhiteSpace(content.Header.Email)
           || !string.IsNullOrWhiteSpace(content.Header.Phone)
           || content.Experiences.Count > 0
           || content.Education.Count > 0
           || content.Skills.Count > 0
           || content.Languages.Count > 0
           || content.Certifications.Count > 0
           || content.Projects.Count > 0;

    // --- Completude (15) ---
    private static int CalculateCompleteness(ResumeContent content, List<AtsIssue> issues)
    {
        var score = 0;

        if (!string.IsNullOrWhiteSpace(content.Header.Email) || !string.IsNullOrWhiteSpace(content.Header.Phone)) score += 4;
        if (!string.IsNullOrWhiteSpace(content.Summary)) score += 3;
        else issues.Add(new AtsIssue("MISSING_SUMMARY", "medium", "Sem resumo profissional.", "Adicione um resumo de 3–5 linhas no perfil."));
        if (content.Skills.Count > 0) score += 3;
        if (content.Education.Count > 0) score += 3;
        if (content.Languages.Count > 0 || !string.IsNullOrWhiteSpace(content.Header.LinkedinUrl)) score += 2;

        return Math.Clamp(score, 0, 15);
    }

    private static string BuildSearchableText(ResumeContent content)
    {
        var parts = new List<string>
        {
            content.Header.Headline ?? "",
            content.Summary ?? "",
            string.Join(" ", content.Skills.Select(s => s.Name)),
            string.Join(" ", content.Languages.Select(l => l.Language)),
            string.Join(" ", content.Certifications.Select(c => c.Name)),
            string.Join(" ", content.Projects.Select(p => p.Name + " " + string.Join(" ", p.Stack))),
            string.Join(" ", content.Experiences.Select(e => $"{e.Title} {e.CompanyName} {e.Description} {string.Join(" ", e.Skills)}"))
        };
        return string.Join(" ", parts);
    }

    private static int CountWords(ResumeContent content)
    {
        var text = BuildSearchableText(content);
        return text.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;
    }
}

/// <summary>
/// Palavra-chave da vaga-alvo (nome, peso, aliases).
/// </summary>
public sealed record JobKeyword(string Name, int Weight, IReadOnlyList<string> Aliases);
