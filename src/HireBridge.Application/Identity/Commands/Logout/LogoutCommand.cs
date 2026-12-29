using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Identity.Commands.Logout;

public sealed record LogoutCommand(string RefreshToken) : IRequest<Result>;

public sealed class LogoutValidator : AbstractValidator<LogoutCommand>
{
    public LogoutValidator()
    {
        RuleFor(x => x.RefreshToken).NotEmpty().MaximumLength(512);
    }
}

public sealed class LogoutHandler(
    ISessionRepository sessions,
    IRefreshTokenService refreshTokens,
    IUnitOfWork uow)
    : IRequestHandler<LogoutCommand, Result>
{
    public async Task<Result> Handle(LogoutCommand cmd, CancellationToken ct)
    {
        var hash = refreshTokens.Hash(cmd.RefreshToken);
        var session = await sessions.GetByRefreshTokenHashAsync(hash, ct);

        if (session is not null)
        {
            session.Revoke();
            await uow.SaveChangesAsync(ct);
        }

        return Result.Success();
    }
}
