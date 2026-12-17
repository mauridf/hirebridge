using FluentAssertions;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Infrastructure.Identity;
using OtpNet;

namespace HireBridge.UnitTests.Identity;

public class TotpServiceTests
{
    private readonly TotpService _sut = new();

    [Fact]
    public void GenerateSecret_ReturnsBase32()
    {
        var secret = _sut.GenerateSecret();
        secret.Should().NotBeNullOrWhiteSpace();
        Base32Encoding.ToBytes(secret).Should().NotBeEmpty();
    }

    [Fact]
    public void Verify_ValidCode_ReturnsTrue()
    {
        var secret = _sut.GenerateSecret();
        var totp = new Totp(Base32Encoding.ToBytes(secret));
        var code = totp.ComputeTotp();
        _sut.Verify(secret, code).Should().BeTrue();
    }

    [Fact]
    public void Verify_InvalidCode_ReturnsFalse()
    {
        var secret = _sut.GenerateSecret();
        _sut.Verify(secret, "000000").Should().BeFalse();
    }

    [Fact]
    public void GetQrCodeUri_ContainsSecretAndIssuer()
    {
        var uri = _sut.GetQrCodeUri("ana@example.com", "JBSWY3DPEHPK3PXP");
        uri.Should().StartWith("otpauth://totp/HireBridge:");
        uri.Should().Contain("secret=JBSWY3DPEHPK3PXP");
    }
}
