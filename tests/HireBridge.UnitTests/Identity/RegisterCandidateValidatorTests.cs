using FluentAssertions;
using HireBridge.Application.Identity.Commands.RegisterCandidate;

namespace HireBridge.UnitTests.Identity;

public class RegisterCandidateValidatorTests
{
    private readonly RegisterCandidateValidator _sut = new();

    private static RegisterCandidateCommand Valid() => new(
        "Ana Souza", "ana@example.com", "SenhaForte#2026", "+5511999999999", true, true, false);

    [Fact]
    public void Validate_ValidCommand_IsValid()
        => _sut.Validate(Valid()).IsValid.Should().BeTrue();

    [Fact]
    public void Validate_ShortPassword_IsInvalid()
    {
        var cmd = Valid() with { Password = "123456789" };
        _sut.Validate(cmd).IsValid.Should().BeFalse();
    }

    [Fact]
    public void Validate_TermsNotAccepted_IsInvalid()
    {
        var cmd = Valid() with { AcceptTerms = false };
        _sut.Validate(cmd).IsValid.Should().BeFalse();
    }

    [Fact]
    public void Validate_PrivacyNotAccepted_IsInvalid()
    {
        var cmd = Valid() with { AcceptPrivacy = false };
        _sut.Validate(cmd).IsValid.Should().BeFalse();
    }
}
