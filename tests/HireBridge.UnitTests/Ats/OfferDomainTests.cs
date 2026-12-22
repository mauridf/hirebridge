using FluentAssertions;
using HireBridge.Domain.Ats;
using Xunit;

namespace HireBridge.UnitTests.Ats;

public class OfferDomainTests
{
    private static Offer CreateOffer(DateTime expiresAt) => Offer.Create(
        Guid.NewGuid(), Guid.NewGuid(), "Dev .NET", 1000000, "BRL", "clt", "[]", null, expiresAt, Guid.NewGuid());

    [Fact]
    public void Accept_WhenExpired_ReturnsOfferExpired()
    {
        var offer = CreateOffer(DateTime.UtcNow.AddDays(-1));
        offer.Send(DateTime.UtcNow.AddDays(-2));
        var r = offer.Accept("127.0.0.1", "hash");
        r.IsFailure.Should().BeTrue();
        r.Error.Code.Should().Be("OFFER_EXPIRED");
    }

    [Fact]
    public void Accept_WhenAlreadyResponded_ReturnsAlreadyResponded()
    {
        var offer = CreateOffer(DateTime.UtcNow.AddDays(7));
        offer.Send(DateTime.UtcNow);
        offer.Accept("127.0.0.1", "hash").IsSuccess.Should().BeTrue();
        offer.Accept("127.0.0.1", "hash").Error.Code.Should().Be("OFFER_ALREADY_RESPONDED");
    }

    [Fact]
    public void Send_WhenExpiresAtInPast_ReturnsValidationError()
    {
        var offer = CreateOffer(DateTime.UtcNow.AddDays(-1));
        offer.Send(DateTime.UtcNow).Error.Code.Should().Be("VALIDATION_ERROR");
    }
}
