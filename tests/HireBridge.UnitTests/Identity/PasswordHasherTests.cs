using FluentAssertions;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Infrastructure.Identity;

namespace HireBridge.UnitTests.Identity;

public class PasswordHasherTests
{
    private readonly PasswordHasher _sut = new();

    [Fact]
    public void Hash_ValidPassword_ReturnsVerifiableHash()
    {
        var hash = _sut.Hash("SenhaForte#2026");
        hash.Should().NotBeNullOrWhiteSpace();
        hash.Should().Contain(".");
        _sut.Verify("SenhaForte#2026", hash).Should().BeTrue();
    }

    [Fact]
    public void Verify_WrongPassword_ReturnsFalse()
    {
        var hash = _sut.Hash("SenhaForte#2026");
        _sut.Verify("OutraSenha#2026", hash).Should().BeFalse();
    }

    [Fact]
    public void Hash_SamePasswordTwice_ReturnsDifferentHashes()
    {
        var h1 = _sut.Hash("SenhaForte#2026");
        var h2 = _sut.Hash("SenhaForte#2026");
        h1.Should().NotBe(h2); // salt aleatório
    }
}
