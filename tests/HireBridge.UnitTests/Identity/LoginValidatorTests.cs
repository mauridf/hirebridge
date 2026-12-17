using FluentAssertions;
using HireBridge.Application.Identity.Commands.Login;

namespace HireBridge.UnitTests.Identity;

public class LoginValidatorTests
{
    private readonly LoginValidator _sut = new();

    [Fact]
    public void Validate_ValidCommand_IsValid()
    {
        var result = _sut.Validate(new LoginCommand("ana@example.com", "SenhaForte#2026", null, null));
        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public void Validate_InvalidEmail_IsInvalid()
    {
        var result = _sut.Validate(new LoginCommand("not-an-email", "SenhaForte#2026", null, null));
        result.IsValid.Should().BeFalse();
    }

    [Fact]
    public void Validate_EmptyPassword_IsInvalid()
    {
        var result = _sut.Validate(new LoginCommand("ana@example.com", "", null, null));
        result.IsValid.Should().BeFalse();
    }
}
