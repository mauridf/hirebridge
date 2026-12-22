using System.Text.RegularExpressions;

namespace HireBridge.Application.Matching.Common;

/// <summary>
/// Calcula o score de matching (0–100) conforme IA_E_MATCHING seção 5.1:
/// score = 0.35*skills + 0.20*experience + 0.15*education + 0.15*location + 0.10*salary + 0.05*languages + bonus (0–10)
/// Atributos protegidos (gênero, raça, idade, deficiência, foto) NUNCA entram no score.
/// </summary>
public static class MatchScoreCalculator
{
    private static readonly Dictionary<string, int> SeniorityRank = new(StringComparer.OrdinalIgnoreCase)
    {
        ["estagio"] = 0,
        ["junior"] = 1,
        ["pleno"] = 2,
        ["senior"] = 3,
        ["especialista"] = 4,
        ["lideranca"] = 5
    };

    private static readonly Dictionary<string, int> EducationRank = new(StringComparer.OrdinalIgnoreCase)
    {
        ["fundamental"] = 0,
        ["medio"] = 1,
        ["tecnico"] = 2,
        ["superior_incompleto"] = 3,
        ["superior"] = 4,
        ["pos"] = 5,
        ["mestrado"] = 6,
        ["doutorado"] = 7,
        ["livre"] = 8
    };

    private static readonly Dictionary<string, int> LanguageRank = new(StringComparer.OrdinalIgnoreCase)
    {
        ["basico"] = 0,
        ["intermediario"] = 1,
        ["avancado"] = 2,
        ["fluente"] = 3,
        ["nativo"] = 4
    };

    public static MatchResult Calculate(MatchInput input)
    {
        var hardFilters = EvaluateHardFilters(input);
        var hardPassed = hardFilters.Count == 0;

        var skills = CalculateSkills(input.Job, input.Candidate);
        var experience = CalculateExperience(input.Job, input.Candidate);
        var education = CalculateEducation(input.Job, input.Candidate);
        var location = CalculateLocation(input.Job, input.Candidate);
        var salary = CalculateSalary(input.Job, input.Candidate);
        var languages = CalculateLanguages(input.Job, input.Candidate);
        var bonus = CalculateBonus(input.Job, input.Candidate);

        var raw = 0.35 * skills.Score + 0.20 * experience.Score + 0.15 * education.Score
                + 0.15 * location.Score + 0.10 * salary.Score + 0.05 * languages.Score
                + bonus.Points;

        var score = Math.Clamp((int)Math.Round(raw), 0, 100);

        var highlights = new List<string>();
        if (skills.Score >= 80) highlights.Add($"Atende {skills.Met}/{skills.Total} skills exigidas");
        if (location.Score >= 85) highlights.Add("Localização compatível");
        if (experience.Score >= 80) highlights.Add("Experiência aderente à vaga");
        if (salary.Score >= 90) highlights.Add("Pretensão salarial dentro da faixa");

        var gaps = new List<string>();
        gaps.AddRange(skills.Gaps);
        if (education.Score < 60) gaps.Add("Formação abaixo da exigida");
        if (languages.Score < 60) gaps.Add("Idioma abaixo do exigido");
        if (salary.Score < 60) gaps.Add("Pretensão salarial acima da faixa");

        return new MatchResult(
            score, hardPassed, hardFilters,
            new MatchBreakdown(
                skills.Score, experience.Score, education.Score, location.Score, salary.Score, languages.Score,
                bonus.Points, skills.Evidence, skills.Gaps, experience.Evidence, education.Evidence,
                location.Evidence, salary.Evidence, languages.Evidence, bonus.Reasons, highlights, gaps));
    }

    // --- Hard filters (must-have) ---
    private static List<string> EvaluateHardFilters(MatchInput input)
    {
        var details = new List<string>();
        var job = input.Job;
        var cand = input.Candidate;

        // Skill obrigatória ausente
        var candidateSkillIds = cand.Skills.Select(s => s.SkillId).ToHashSet();
        foreach (var js in job.Skills.Where(s => s.IsRequired))
        {
            if (!candidateSkillIds.Contains(js.SkillId))
                details.Add($"Skill obrigatória ausente: {js.Name}");
        }

        // Vaga PcD exclusiva
        if (job.IsPcd && !cand.IsPcd)
            details.Add("Vaga exclusiva para PcD");

        // Localização obrigatória (presencial/híbrido) sem relocação
        if (!string.Equals(job.WorkModel, "Remote", StringComparison.OrdinalIgnoreCase) && !cand.WillingToRelocate)
        {
            var sameCity = string.Equals(cand.City, job.City, StringComparison.OrdinalIgnoreCase)
                && string.Equals(cand.State, job.State, StringComparison.OrdinalIgnoreCase);
            if (!sameCity)
                details.Add("Localização incompatível e candidato não aceita relocação");
        }

        // Requisito legal: idioma obrigatório (nível mínimo) — trata como hard filter se exigido
        if (!string.IsNullOrWhiteSpace(job.RequiredLanguages.FirstOrDefault()))
        {
            var reqLang = job.RequiredLanguages.First();
            var reqLevel = LanguageRank.GetValueOrDefault(job.RequiredLanguageLevel ?? "intermediario", 1);
            var candLang = cand.Languages.FirstOrDefault(l => string.Equals(l.Language, reqLang, StringComparison.OrdinalIgnoreCase));
            var candLevel = candLang is null ? -1 : LanguageRank.GetValueOrDefault(candLang.Proficiency, 0);
            if (candLevel < reqLevel)
                details.Add($"Idioma obrigatório ausente/abaixo: {reqLang} ({job.RequiredLanguageLevel})");
        }

        return details;
    }

    // --- Skills (35%) ---
    private static (int Score, int Met, int Total, List<string> Evidence, List<string> Gaps) CalculateSkills(JobMatchInput job, CandidateMatchInput cand)
    {
        if (job.Skills.Count == 0) return (100, 0, 0, [], []);

        var candSkills = cand.Skills.ToDictionary(s => s.SkillId);
        var totalWeight = 0.0;
        var matchedWeight = 0.0;
        var evidence = new List<string>();
        var gaps = new List<string>();
        var met = 0;

        foreach (var js in job.Skills)
        {
            var weight = js.IsRequired ? js.Weight * 3 : js.Weight;
            totalWeight += (double)weight;

            if (!candSkills.TryGetValue(js.SkillId, out var cs))
            {
                gaps.Add(js.Name);
                continue;
            }

            var levelRank = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase)
            { ["basico"] = 0, ["intermediario"] = 1, ["avancado"] = 2, ["especialista"] = 3 };

            var requiredLevel = js.Level is null ? 1 : levelRank.GetValueOrDefault(js.Level, 1);
            var candLevel = levelRank.GetValueOrDefault(cs.Level, 1);
            var yearsOk = !js.MinYears.HasValue || (cs.YearsExperience ?? 0) >= js.MinYears.Value;

            double matchFactor;
            if (candLevel >= requiredLevel && yearsOk) matchFactor = 1.0;
            else if (candLevel >= requiredLevel && !yearsOk) matchFactor = 0.8;
            else if (candLevel < requiredLevel) matchFactor = 0.5;
            else matchFactor = 0.3;

            matchedWeight += (double)weight * matchFactor;
            met++;
            evidence.Add($"{js.Name} ({cs.Level}, {cs.YearsExperience ?? 0} anos)");
        }

        var score = totalWeight == 0 ? 0 : (int)Math.Round(matchedWeight / totalWeight * 100);
        return (Math.Clamp(score, 0, 100), met, job.Skills.Count, evidence, gaps);
    }

    // --- Experiência (20%) ---
    private static (int Score, List<string> Evidence) CalculateExperience(JobMatchInput job, CandidateMatchInput cand)
    {
        var totalMonths = cand.Experiences.Sum(e => e.Months);
        var years = totalMonths / 12.0;

        // Anos exigidos: se houver skill com MinYears, usa o maior; senão, assume 0
        var requiredYears = job.Skills.Where(s => s.MinYears.HasValue).Select(s => (double)s.MinYears!.Value).DefaultIfEmpty(0).Max();
        var yearsScore = requiredYears == 0 ? 100 : (int)Math.Round(Math.Min(1.0, years / requiredYears) * 100);

        // Relevância: sobreposição de palavras do título/descrição com o título da vaga
        var jobWords = Tokenize(job.Title + " " + (job.Area ?? ""));
        var expWords = cand.Experiences.SelectMany(e => Tokenize(e.Title + " " + (e.Description ?? ""))).ToHashSet();
        var overlap = jobWords.Count > 0 ? (double)jobWords.Count(w => expWords.Contains(w)) / jobWords.Count : 0;
        var relevanceScore = (int)Math.Round(overlap * 100);

        // Senioridade: compara a senioridade da vaga com a do candidato (desired_seniority)
        var jobRank = SeniorityRank.GetValueOrDefault(job.Seniority, 2);
        var candRank = SeniorityRank.GetValueOrDefault(cand.DesiredSeniority ?? "pleno", 2);
        var seniorityScore = jobRank == candRank ? 100 : candRank == jobRank + 1 ? 80 : candRank == jobRank - 1 ? 50 : 20;

        var score = (int)Math.Round(0.5 * yearsScore + 0.3 * relevanceScore + 0.2 * seniorityScore);
        var evidence = new List<string> { $"{years:0.#} anos de experiência", $"Senioridade: {cand.DesiredSeniority ?? "não informada"}" };
        return (Math.Clamp(score, 0, 100), evidence);
    }

    // --- Formação (15%) ---
    private static (int Score, List<string> Evidence) CalculateEducation(JobMatchInput job, CandidateMatchInput cand)
    {
        var requiredRank = EducationRank.GetValueOrDefault(job.EducationLevel, 4);
        var bestRank = cand.Education.Count == 0 ? -1 : cand.Education.Max(e => EducationRank.GetValueOrDefault(e.Level, 0));

        int score;
        if (requiredRank == 0) score = 100;
        else if (bestRank >= requiredRank) score = 100;
        else if (bestRank == requiredRank - 1) score = 60;
        else if (bestRank == requiredRank - 2) score = 20;
        else score = 0;

        return (score, [$"Formação: {(cand.Education.FirstOrDefault()?.Level ?? "não informada")}"]);
    }

    // --- Localização e modelo (15%) ---
    private static (int Score, List<string> Evidence) CalculateLocation(JobMatchInput job, CandidateMatchInput cand)
    {
        if (string.Equals(job.WorkModel, "Remote", StringComparison.OrdinalIgnoreCase) || job.IsRemoteAnywhere)
            return (100, ["Vaga remota"]);

        if (string.Equals(cand.City, job.City, StringComparison.OrdinalIgnoreCase)
            && string.Equals(cand.State, job.State, StringComparison.OrdinalIgnoreCase))
            return (100, ["Mesma cidade"]);

        if (string.Equals(cand.State, job.State, StringComparison.OrdinalIgnoreCase))
            return cand.WillingToRelocate ? (70, ["Mesmo estado, disposto a mudar"]) : (20, ["Mesmo estado, sem relocação"]);

        return cand.WillingToRelocate ? (50, ["Outro estado, disposto a mudar"]) : (0, ["Localização incompatível"]);
    }

    // --- Salário (10%) ---
    private static (int Score, List<string> Evidence) CalculateSalary(JobMatchInput job, CandidateMatchInput cand)
    {
        if (!job.SalaryVisible || !job.SalaryMaxCents.HasValue)
            return (70, ["Vaga sem salário visível"]);

        if (!cand.DesiredSalaryCents.HasValue)
            return (60, ["Candidato sem pretensão"]);

        var desired = cand.DesiredSalaryCents.Value;
        var max = job.SalaryMaxCents.Value;

        if (desired <= max) return (100, ["Pretensão dentro da faixa"]);
        if (desired <= max * 1.10) return (70, ["Pretensão até 10% acima"]);
        if (desired <= max * 1.20) return (40, ["Pretensão até 20% acima"]);
        return (0, ["Pretensão acima de 20%"]);
    }

    // --- Idiomas (5%) ---
    private static (int Score, List<string> Evidence) CalculateLanguages(JobMatchInput job, CandidateMatchInput cand)
    {
        if (job.RequiredLanguages.Count == 0) return (100, ["Vaga não exige idioma"]);

        var reqLang = job.RequiredLanguages.First();
        var reqLevel = LanguageRank.GetValueOrDefault(job.RequiredLanguageLevel ?? "intermediario", 1);
        var candLang = cand.Languages.FirstOrDefault(l => string.Equals(l.Language, reqLang, StringComparison.OrdinalIgnoreCase));
        if (candLang is null) return (0, [$"Idioma ausente: {reqLang}"]);

        var candLevel = LanguageRank.GetValueOrDefault(candLang.Proficiency, 0);
        if (candLevel >= reqLevel) return (100, [$"{reqLang}: {candLang.Proficiency}"]);
        if (candLevel == reqLevel - 1) return (50, [$"{reqLang}: um nível abaixo"]);
        return (0, [$"{reqLang}: abaixo do exigido"]);
    }

    // --- Bônus (0–10) ---
    private static (int Points, List<string> Reasons) CalculateBonus(JobMatchInput job, CandidateMatchInput cand)
    {
        var points = 0;
        var reasons = new List<string>();

        if (cand.AvailabilityImmediate) { points += 3; reasons.Add("Disponibilidade imediata"); }
        if (cand.ProfileVerified) { points += 3; reasons.Add("Perfil verificado"); }
        // Indicação, follow, carta personalizada: não disponíveis neste cálculo (serão adicionados depois)
        return (Math.Min(points, 10), reasons);
    }

    private static List<string> Tokenize(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return [];
        return Regex.Matches(text.ToLowerInvariant(), @"[a-z0-9]+")
            .Select(m => m.Value)
            .Where(w => w.Length > 2)
            .ToList();
    }
}
