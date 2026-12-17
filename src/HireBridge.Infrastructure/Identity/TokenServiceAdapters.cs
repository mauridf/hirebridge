using HireBridge.Application.Identity.Abstractions;
using Microsoft.Extensions.Options;

namespace HireBridge.Infrastructure.Identity;

public sealed class AccessTokenServiceAdapter(IOptions<JwtOptions> options) : IAccessTokenService
{
    private readonly JwtTokenService _inner = new(options);

    public string CreateAccessToken(Guid userId, string email, string? role, Guid? companyId, bool isSuperAdmin, Guid sessionId)
        => _inner.CreateAccessToken(userId, email, role, companyId, isSuperAdmin, sessionId);
}

public sealed class RefreshTokenServiceAdapter : IRefreshTokenService
{
    private readonly JwtTokenService _inner = new(Options.Create(new JwtOptions()));

    public string Create() => _inner.CreateRefreshToken();
    public string Hash(string token) => _inner.HashRefreshToken(token);
}
