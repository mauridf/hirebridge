using System.IdentityModel.Tokens.Jwt;
using System.Security.Cryptography;
using FluentAssertions;
using HireBridge.Infrastructure.Identity;
using Microsoft.Extensions.Options;

namespace HireBridge.UnitTests.Identity;

public class JwtTokenServiceTests
{
    private static JwtOptions CreateOptions()
    {
        using var rsa = RSA.Create(2048);
        return new JwtOptions
        {
            Issuer = "http://localhost:5080",
            Audience = "http://localhost:3000",
            PrivateKeyBase64 = Convert.ToBase64String(rsa.ExportPkcs8PrivateKey()),
            PublicKeyBase64 = Convert.ToBase64String(rsa.ExportSubjectPublicKeyInfo()),
            AccessTokenMinutes = 15
        };
    }

    [Fact]
    public void CreateAccessToken_ContainsExpectedClaims()
    {
        var options = Options.Create(CreateOptions());
        var sut = new JwtTokenService(options);
        var userId = Guid.NewGuid();
        var sessionId = Guid.NewGuid();

        var token = sut.CreateAccessToken(userId, "ana@example.com", "candidate", null, false, sessionId);

        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(token);
        jwt.Subject.Should().Be(userId.ToString());
        jwt.Claims.Should().Contain(c => c.Type == "email" && c.Value == "ana@example.com");
        jwt.Claims.Should().Contain(c => c.Type == "role" && c.Value == "candidate");
        jwt.Claims.Should().Contain(c => c.Type == "session_id" && c.Value == sessionId.ToString());
    }

    [Fact]
    public void CreateRefreshToken_ReturnsUniqueTokens()
    {
        var sut = new JwtTokenService(Options.Create(new JwtOptions()));
        var t1 = sut.CreateRefreshToken();
        var t2 = sut.CreateRefreshToken();
        t1.Should().NotBe(t2);
    }

    [Fact]
    public void HashRefreshToken_IsDeterministic()
    {
        var sut = new JwtTokenService(Options.Create(new JwtOptions()));
        var token = sut.CreateRefreshToken();
        sut.HashRefreshToken(token).Should().Be(sut.HashRefreshToken(token));
    }
}
