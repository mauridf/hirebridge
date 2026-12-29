using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Identity.Enums;
using MediatR;

namespace HireBridge.Application.Identity.Commands.RefreshToken;

public sealed record RefreshTokenCommand(string RefreshToken) : IRequest<Result<RefreshTokenResponse>>;

public sealed class RefreshTokenValidator : AbstractValidator<RefreshTokenCommand>
{
    public RefreshTokenValidator()
    {
        RuleFor(x => x.RefreshToken).NotEmpty().MaximumLength(512);
    }
}

public sealed record RefreshTokenResponse(string AccessToken, int ExpiresIn, string NewRefreshToken);

public sealed class RefreshTokenHandler(
    ISessionRepository sessions,
    IUserRepository users,
    IRefreshTokenService refreshTokens,
    IAccessTokenService accessTokens,
    IUnitOfWork uow)
    : IRequestHandler<RefreshTokenCommand, Result<RefreshTokenResponse>>
{
    public async Task<Result<RefreshTokenResponse>> Handle(RefreshTokenCommand cmd, CancellationToken ct)
    {
        var hash = refreshTokens.Hash(cmd.RefreshToken);
        var session = await sessions.GetByRefreshTokenHashAsync(hash, ct);

        if (session is null || !session.IsActive())
            return Result.Failure<RefreshTokenResponse>(Error.Unauthorized("AUTH_TOKEN_EXPIRED", "Sessão expirada ou inválida."));

        var user = await users.GetByIdAsync(session.UserId, ct);
        if (user is null || user.Status != UserStatus.Active)
            return Result.Failure<RefreshTokenResponse>(Error.Unauthorized("AUTH_SESSION_REVOKED", "Sessão revogada."));

        // Rotação do refresh token (SECURITY.md 3.2)
        var newRefresh = refreshTokens.Create();
        session.Rotate(refreshTokens.Hash(newRefresh), DateTime.UtcNow.AddDays(7));
        await uow.SaveChangesAsync(ct);

        var accessToken = accessTokens.CreateAccessToken(user.Id, user.Email, "candidate", session.CompanyId, user.IsSuperAdmin, session.Id);

        return Result.Success(new RefreshTokenResponse(accessToken, 900, newRefresh));
    }
}
