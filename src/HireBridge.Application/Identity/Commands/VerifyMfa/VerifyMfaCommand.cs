using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Application.Identity.Commands.Login;
using HireBridge.Domain.Common;
using HireBridge.Domain.Identity;
using MediatR;

namespace HireBridge.Application.Identity.Commands.VerifyMfa;

public sealed record VerifyMfaCommand(Guid UserId, string Code, string? Ip, string? UserAgent)
    : IRequest<Result<LoginResponse>>;

public sealed class VerifyMfaHandler(
    IUserRepository users,
    ISessionRepository sessions,
    ITotpService totp,
    ISecretProtector protector,
    IAccessTokenService accessTokens,
    IRefreshTokenService refreshTokens,
    IUnitOfWork uow)
    : IRequestHandler<VerifyMfaCommand, Result<LoginResponse>>
{
    public async Task<Result<LoginResponse>> Handle(VerifyMfaCommand cmd, CancellationToken ct)
    {
        var user = await users.GetByIdAsync(cmd.UserId, ct);
        if (user is null || !user.MfaEnabled || string.IsNullOrEmpty(user.MfaSecretEncrypted))
            return Result.Failure<LoginResponse>(Error.Unauthorized("AUTH_MFA_INVALID", "MFA não configurado."));

        var secret = protector.Unprotect(user.MfaSecretEncrypted);
        if (!totp.Verify(secret, cmd.Code))
            return Result.Failure<LoginResponse>(Error.Unauthorized("AUTH_MFA_INVALID", "Código inválido."));

        var refreshToken = refreshTokens.Create();
        var session = Session.Create(user.Id, refreshTokens.Hash(refreshToken), DateTime.UtcNow.AddDays(7), cmd.UserAgent, cmd.Ip);
        await sessions.AddAsync(session, ct);
        user.RecordLoginSuccess();
        await uow.SaveChangesAsync(ct);

        var accessToken = accessTokens.CreateAccessToken(user.Id, user.Email, "candidate", null, user.IsSuperAdmin, session.Id);

        return Result.Success(new LoginResponse(
            accessToken, 900,
            new UserInfo(user.Id, user.FullName, user.Email, user.IsSuperAdmin),
            false, null, refreshToken));
    }
}
