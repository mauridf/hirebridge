using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Identity;
using MediatR;

namespace HireBridge.Application.Identity.Commands.VerifyEmail;

public sealed record VerifyEmailCommand(string Token) : IRequest<Result>;

public sealed class VerifyEmailValidator : AbstractValidator<VerifyEmailCommand>
{
    public VerifyEmailValidator()
    {
        RuleFor(x => x.Token).NotEmpty().MaximumLength(512);
    }
}

public sealed class VerifyEmailHandler(
    IEmailTokenRepository emailTokens,
    IUserRepository users,
    IRefreshTokenService refreshTokens,
    IUnitOfWork uow)
    : IRequestHandler<VerifyEmailCommand, Result>
{
    public async Task<Result> Handle(VerifyEmailCommand cmd, CancellationToken ct)
    {
        var hash = refreshTokens.Hash(cmd.Token);
        var token = await emailTokens.GetByHashAsync(hash, EmailTokenKind.VerifyEmail, ct);

        if (token is null || !token.IsValid())
            return Result.Failure(Error.Validation("Token inválido ou expirado.", "INVALID_TOKEN"));

        var user = await users.GetByIdAsync(token.UserId, ct);
        if (user is null)
            return Result.Failure(Error.NotFound());

        user.MarkEmailVerified();
        token.MarkUsed();
        await uow.SaveChangesAsync(ct);

        return Result.Success();
    }
}
