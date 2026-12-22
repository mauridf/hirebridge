using FluentAssertions;
using HireBridge.Application.Matching.Common;
using Xunit;

namespace HireBridge.UnitTests.Matching;

public class MatchScoreCalculatorTests
{
    private static MatchInput BuildInput(
        string[] jobSkills = null!, string[] candSkills = null!,
        string jobSeniority = "pleno", string candSeniority = "pleno",
        string jobEducation = "superior", string candEducation = "superior",
        string jobWorkModel = "remote", string candCity = "São Paulo", string candState = "SP",
        int? jobSalaryMax = 1200000, int? candSalary = 1000000,
        bool salaryVisible = true, bool isPcd = false, bool candIsPcd = false,
        string? requiredLanguage = null, string? candLanguage = null, string? candLevel = null)
    {
        jobSkills ??= ["C#", ".NET"];
        candSkills ??= ["C#", ".NET"];

        var job = new JobMatchInput(
            Guid.NewGuid(), "Desenvolvedor Backend .NET", "Tecnologia", jobSeniority, jobEducation,
            jobWorkModel, "clt", 800000, jobSalaryMax, salaryVisible, isPcd,
            "São Paulo", "SP", -23.5m, -46.6m, false,
            jobSkills.Select((s, i) => new JobSkillInput(Guid.NewGuid(), s, true, 1.0m, 3, "avancado")).ToList(),
            requiredLanguage is null ? [] : [requiredLanguage], "avancado");

        var cand = new CandidateMatchInput(
            Guid.NewGuid(), "Backend .NET", "Desenvolvedor Backend", candSeniority,
            candCity, candState, -23.5m, -46.6m, false, candSalary, candIsPcd,
            candSkills.Select(s => new CandidateSkillInput(Guid.NewGuid(), s, "avancado", 4)).ToList(),
            candLanguage is null ? [] : [new CandidateLanguageInput(candLanguage, candLevel ?? "intermediario")],
            [new CandidateExperienceInput("Dev .NET", "Acme", "APIs", 48, true)],
            [new CandidateEducationInput(candEducation, "completed")],
            90, true, true);

        return new MatchInput(job, cand);
    }

    [Fact]
    public void Calculate_WhenScoreExceeds100_IsClamped()
    {
        var result = MatchScoreCalculator.Calculate(BuildInput());
        result.Score.Should().BeLessThanOrEqualTo(100);
    }

    [Fact]
    public void Calculate_WithRequiredSkillMissing_FailsHardFilter()
    {
        var result = MatchScoreCalculator.Calculate(BuildInput(jobSkills: ["C#", "Kubernetes"], candSkills: ["C#"]));
        result.HardFiltersPassed.Should().BeFalse();
        result.HardFilterDetails.Should().Contain(d => d.Contains("Kubernetes"));
    }

    [Fact]
    public void Calculate_WhenPcdExclusiveAndCandidateNotPcd_FailsHardFilter()
    {
        var result = MatchScoreCalculator.Calculate(BuildInput(isPcd: true, candIsPcd: false));
        result.HardFiltersPassed.Should().BeFalse();
        result.HardFilterDetails.Should().Contain(d => d.Contains("PcD"));
    }

    [Fact]
    public void Calculate_ProtectedAttributes_NeverAffectScore()
    {
        var baseline = MatchScoreCalculator.Calculate(BuildInput());
        var withPcd = MatchScoreCalculator.Calculate(BuildInput(candIsPcd: true));
        // PcD é atributo protegido; só afeta hard filter se a vaga for exclusiva (não é o caso)
        withPcd.Score.Should().Be(baseline.Score);
    }

    [Fact]
    public void Calculate_RemoteJob_LocationScoreIs100()
    {
        var result = MatchScoreCalculator.Calculate(BuildInput(jobWorkModel: "remote", candCity: "Curitiba", candState: "PR"));
        result.Breakdown.LocationScore.Should().Be(100);
    }
}
