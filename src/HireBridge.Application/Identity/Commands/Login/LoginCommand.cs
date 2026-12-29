using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Identity;
using HireBridge.Domain.Identity.Enums;
using MediatR;

namespace HireBridge.Application.Identity.Commands.Login;

public sealed record LoginCommand(string Email, string Password, string? Ip, string? UserAgent)
    : IRequest<Result<LoginResponse>>;

public sealed record LoginResponse(
    string AccessToken,
    int ExpiresIn,
    UserInfo User,
    bool RequiresMfa,
    string? ChallengeId,
    string? RefreshToken = null);

public sealed record UserInfo(Guid Id, string FullName, string Email, bool IsSuperAdmin);

public sealed class LoginValidator : AbstractValidator<LoginCommand>
{
    public LoginValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Password).NotEmpty();
    }
}

public sealed class LoginHandler(
    IUserRepository users,
    ISessionRepository sessions,
    ILoginAttemptRepository loginAttempts,
    IPasswordHasher passwordHasher,
    IAccessTokenService accessTokens,
    IRefreshTokenService refreshTokens,
    IUnitOfWork uow)
    : IRequestHandler<LoginCommand, Result<LoginResponse>>
{
    public async Task<Result<LoginResponse>> Handle(LoginCommand cmd, CancellationToken ct)
    {
        var user = await users.GetByEmailAsync(cmd.Email, ct);

        if (user is null || !passwordHasher.Verify(cmd.Password, user.PasswordHash))
        {
            await loginAttempts.AddAsync(LoginAttempt.Create(cmd.Email, cmd.Ip, false, "invalid_credentials"), ct);
            if (user is not null)
            {
                user.RecordLoginFailure();
                await uow.SaveChangesAsync(ct);
            }
            return Result.Failure<LoginResponse>(Error.Unauthorized());
        }

        if (user.IsLockedOut())
            return Result.Failure<LoginResponse>(Error.Unauthorized("AUTH_ACCOUNT_LOCKED", "Conta temporariamente bloqueada."));

        if (user.Status == UserStatus.Suspended || user.Status == UserStatus.Deleted)
            return Result.Failure<LoginResponse>(Error.Forbidden("AUTH_ACCOUNT_DISABLED", "Conta desativada."));

        // MFA (TOTP) — se habilitado, retorna challenge (202)
        if (user.MfaEnabled)
        {
            await loginAttempts.AddAsync(LoginAttempt.Create(cmd.Email, cmd.Ip, true, "mfa_required"), ct);
            user.RecordLoginSuccess();
            await uow.SaveChangesAsync(ct);
            return Result.Success(new LoginResponse(
                AccessToken: string.Empty,
                ExpiresIn: 0,
                User: new UserInfo(user.Id, user.FullName, user.Email, user.IsSuperAdmin),
                RequiresMfa: true,
                ChallengeId: user.Id.ToString()));
        }

        var refreshToken = refreshTokens.Create();
        var session = Session.Create(user.Id, refreshTokens.Hash(refreshToken), DateTime.UtcNow.AddDays(7), cmd.UserAgent, cmd.Ip);
        await sessions.AddAsync(session, ct);

        user.RecordLoginSuccess();
        await loginAttempts.AddAsync(LoginAttempt.Create(cmd.Email, cmd.Ip, true, null), ct);
        await uow.SaveChangesAsync(ct);

        var accessToken = accessTokens.CreateAccessToken(user.Id, user.Email, "candidate", null, user.IsSuperAdmin, session.Id);

        return Result.Success(new LoginResponse(
            AccessToken: accessToken,
            ExpiresIn: 900,
            User: new UserInfo(user.Id, user.FullName, user.Email, user.IsSuperAdmin),
            RequiresMfa: false,
            ChallengeId: null,
            RefreshToken: refreshToken));
    }
}
