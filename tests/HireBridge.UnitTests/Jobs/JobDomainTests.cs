using FluentAssertions;
using HireBridge.Domain.Jobs;
using HireBridge.Domain.Jobs.Enums;
using Xunit;

namespace HireBridge.UnitTests.Jobs;

public class JobDomainTests
{
    private static Job CreateDraft() => Job.Create(
        Guid.NewGuid(), Guid.NewGuid(), "Dev Backend", "Tech", Seniority.Pleno, EducationLevel.Superior,
        WorkModel.Hybrid, WorkPeriod.FullTime, ContractType.Clt, "Descrição", null, "Req", null,
        800000, 1200000, true, 1, false, "Carlos", "carlos@acme.com.br", null);

    [Fact]
    public void Publish_WithoutStages_ReturnsNotReady()
    {
        var job = CreateDraft();
        var result = job.Publish(DateTime.UtcNow);
        result.IsFailure.Should().BeTrue();
        result.Error.Code.Should().Be("JOB_NOT_READY");
    }

    [Fact]
    public void Publish_WithStagesAndLocation_Succeeds()
    {
        var job = CreateDraft();
        job.SetStages([("Triagem", StageKind.Screening, 1, 3)]);
        job.SetLocation("01310-100", "Av. Paulista", "1000", null, "Bela Vista", "São Paulo", "SP", "BR", false, null, null);
        var result = job.Publish(DateTime.UtcNow);
        result.IsSuccess.Should().BeTrue();
        job.Status.Should().Be(JobStatus.Published);
    }

    [Fact]
    public void Pause_WhenNotPublished_ReturnsInvalidTransition()
    {
        var job = CreateDraft();
        job.Pause().Error.Code.Should().Be("JOB_INVALID_TRANSITION");
    }

    [Fact]
    public void Close_FromPublished_PreservesApplications()
    {
        var job = CreateDraft();
        job.SetStages([("Triagem", StageKind.Screening, 1, 3)]);
        job.SetLocation("01310-100", "Av. Paulista", "1000", null, "Bela Vista", "São Paulo", "SP", "BR", false, null, null);
        job.Publish(DateTime.UtcNow);
        job.IncrementApplications();
        job.Close();
        job.Status.Should().Be(JobStatus.Closed);
        job.ApplicationsCount.Should().Be(1);
    }
}
