using FluentAssertions;
using HireBridge.Domain.Identity;
using HireBridge.Domain.Identity.Enums;

namespace HireBridge.UnitTests.Identity;

public class UserDomainTests
{
    [Fact]
    public void RecordLoginFailure_FiveTimes_LocksUser()
    {
        var user = User.CreateCandidate("Ana", "ana@example.com", "hash", null);

        for (var i = 0; i < 5; i++) user.RecordLoginFailure();

        user.FailedLoginCount.Should().Be(5);
        user.IsLockedOut().Should().BeTrue();
    }

    [Fact]
    public void RecordLoginSuccess_ResetsFailures()
    {
        var user = User.CreateCandidate("Ana", "ana@example.com", "hash", null);
        user.RecordLoginFailure();
        user.RecordLoginSuccess();

        user.FailedLoginCount.Should().Be(0);
        user.IsLockedOut().Should().BeFalse();
    }

    [Fact]
    public void MarkEmailVerified_ActivatesUser()
    {
        var user = User.CreateCandidate("Ana", "ana@example.com", "hash", null);
        user.MarkEmailVerified();

        user.Status.Should().Be(UserStatus.Active);
        user.EmailVerifiedAt.Should().NotBeNull();
    }

    [Fact]
    public void EnableMfa_SetsFlagAndSecret()
    {
        var user = User.CreateCandidate("Ana", "ana@example.com", "hash", null);
        user.EnableMfa("encrypted-secret");

        user.MfaEnabled.Should().BeTrue();
        user.MfaSecretEncrypted.Should().Be("encrypted-secret");
    }

    [Fact]
    public void CreateSuperAdmin_IsActiveAndSuperadmin()
    {
        var user = User.CreateSuperAdmin("Mauricio", "mauricio@hirebridge.com.br", "hash");
        user.IsSuperAdmin.Should().BeTrue();
        user.Status.Should().Be(UserStatus.Active);
        user.EmailVerifiedAt.Should().NotBeNull();
    }
}
