using FluentAssertions;
using HireBridge.Application.Resumes.Common;
using Xunit;

namespace HireBridge.UnitTests.Resumes;

public class AtsScoreCalculatorTests
{
    private static ResumeContent BuildContent() => new()
    {
        Header = new ResumeHeader { FullName = "Ana Souza", Email = "ana@example.com", Phone = "+5511999999999", City = "São Paulo", State = "SP" },
        Summary = "Desenvolvedora Backend .NET com 4 anos de experiência.",
        Experiences = [new ResumeExperience { CompanyName = "Acme", Title = "Dev .NET", StartDate = "2023-01", IsCurrent = true, Description = "Reduzi latência em 35%." }],
        Education = [new ResumeEducation { Institution = "USP", Degree = "Ciência da Computação", Level = "superior", StartYear = 2018, EndYear = 2022 }],
        Skills = [new ResumeSkill { Name = "C#" }, new ResumeSkill { Name = ".NET" }],
        Languages = [new ResumeLanguage { Language = "Inglês", Proficiency = "avancado" }]
    };

    [Fact]
    public void Calculate_CompleteResume_HasHighScore()
    {
        var result = AtsScoreCalculator.Calculate(BuildContent());
        result.Score.Should().BeGreaterThanOrEqualTo(70);
        result.Dimensions.Parseability.Should().BeGreaterThan(0);
    }

    [Fact]
    public void Calculate_WithTargetJobKeywords_ScoresMatchedAndMissing()
    {
        var keywords = new List<JobKeyword> { new("C#", 3, []), new("Kubernetes", 1, []) };
        var result = AtsScoreCalculator.Calculate(BuildContent(), keywords);
        result.MatchedKeywords.Should().Contain("C#");
        result.MissingKeywords.Should().Contain("Kubernetes");
    }

    [Fact]
    public void Calculate_EmptyResume_HasLowScore()
    {
        var result = AtsScoreCalculator.Calculate(new ResumeContent());
        result.Score.Should().BeLessThan(40);
    }
}
