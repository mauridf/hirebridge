using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Identity;
using HireBridge.Domain.Identity.Enums;
using MediatR;

namespace HireBridge.Application.Identity.Commands.ForgotPassword;

public sealed record ForgotPasswordCommand(string Email) : IRequest<Result>;

public sealed class ForgotPasswordValidator : AbstractValidator<ForgotPasswordCommand>
{
    public ForgotPasswordValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(320);
    }
}

public sealed class ForgotPasswordHandler(
    IUserRepository users,
    IEmailTokenRepository emailTokens,
    IRefreshTokenService refreshTokens,
    IEmailSender emailSender,
    IUnitOfWork uow)
    : IRequestHandler<ForgotPasswordCommand, Result>
{
    public async Task<Result> Handle(ForgotPasswordCommand cmd, CancellationToken ct)
    {
        var user = await users.GetByEmailAsync(cmd.Email, ct);

        // Sempre retorna sucesso (não enumera contas)
        if (user is null || user.Status == UserStatus.Deleted)
            return Result.Success();

        var token = refreshTokens.Create();
        var hash = refreshTokens.Hash(token);
        await emailTokens.AddAsync(EmailToken.Create(user.Id, EmailTokenKind.ResetPassword, hash, DateTime.UtcNow.AddMinutes(30)), ct);
        await uow.SaveChangesAsync(ct);

        await emailSender.SendPasswordResetEmailAsync(user.Email, user.FullName, token, ct);

        return Result.Success();
    }
}
