using FluentAssertions;
using HireBridge.Domain.Ats;
using HireBridge.Domain.Ats.Enums;
using Xunit;
using JobApplication = HireBridge.Domain.Ats.Application;

namespace HireBridge.UnitTests.Ats;

public class ApplicationDomainTests
{
    private static JobApplication CreateApp() => JobApplication.Create(
        Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(),
        ApplicationSource.Direct, null, null, null, null);

    [Fact]
    public void Reject_WithoutReason_ReturnsValidationError()
    {
        var app = CreateApp();
        var r = app.Reject("", null, Guid.NewGuid());
        r.IsFailure.Should().BeTrue();
        r.Error.Code.Should().Be("VALIDATION_ERROR");
    }

    [Fact]
    public void Withdraw_WhenHired_ReturnsClosed()
    {
        var app = CreateApp();
        app.Hire(Guid.NewGuid());
        app.Withdraw().Error.Code.Should().Be("APPLICATION_CLOSED");
    }

    [Fact]
    public void MoveToStage_AddsEventWithFromTo()
    {
        var app = CreateApp();
        var stage = Guid.NewGuid();
        app.MoveToStage(stage, 3, "received", null, Guid.NewGuid(), "nota");
        app.StageId.Should().Be(stage);
        app.SlaDueAt.Should().NotBeNull();
        app.Events.Should().Contain(e => e.Type == "stage.changed");
    }

    [Fact]
    public void AnonymizeForLgpd_ClearsPersonalFields()
    {
        var app = JobApplication.Create(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(),
            ApplicationSource.Direct, null, "carta", 80, "{}");
        app.AnonymizeForLgpd();
        app.CoverLetter.Should().BeNull();
        app.MatchBreakdownJson.Should().BeNull();
        app.RejectionReason.Should().Be("anonimizado");
    }
}
