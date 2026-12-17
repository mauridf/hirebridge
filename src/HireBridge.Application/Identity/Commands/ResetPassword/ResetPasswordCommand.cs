using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Identity;
using MediatR;

namespace HireBridge.Application.Identity.Commands.ResetPassword;

public sealed record ResetPasswordCommand(string Token, string NewPassword) : IRequest<Result>;

public sealed class ResetPasswordValidator : AbstractValidator<ResetPasswordCommand>
{
    public ResetPasswordValidator()
    {
        RuleFor(x => x.Token).NotEmpty();
        RuleFor(x => x.NewPassword).NotEmpty().MinimumLength(10).MaximumLength(128);
    }
}

public sealed class ResetPasswordHandler(
    IEmailTokenRepository emailTokens,
    IUserRepository users,
    IPasswordHasher passwordHasher,
    IRefreshTokenService refreshTokens,
    IUnitOfWork uow)
    : IRequestHandler<ResetPasswordCommand, Result>
{
    public async Task<Result> Handle(ResetPasswordCommand cmd, CancellationToken ct)
    {
        var hash = refreshTokens.Hash(cmd.Token);
        var token = await emailTokens.GetByHashAsync(hash, EmailTokenKind.ResetPassword, ct);

        if (token is null || !token.IsValid())
            return Result.Failure(Error.Validation("Token inválido ou expirado.", "INVALID_TOKEN"));

        var user = await users.GetByIdAsync(token.UserId, ct);
        if (user is null)
            return Result.Failure(Error.NotFound());

        user.ChangePassword(passwordHasher.Hash(cmd.NewPassword));
        token.MarkUsed();
        await uow.SaveChangesAsync(ct);

        return Result.Success();
    }
}
