using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Identity.Commands.EnableMfa;

public sealed record EnableMfaCommand(Guid UserId) : IRequest<Result<EnableMfaResponse>>;

public sealed record EnableMfaResponse(string Secret, string QrCodeUri);

public sealed class EnableMfaHandler(
    IUserRepository users,
    ITotpService totp,
    ISecretProtector protector,
    IUnitOfWork uow)
    : IRequestHandler<EnableMfaCommand, Result<EnableMfaResponse>>
{
    public async Task<Result<EnableMfaResponse>> Handle(EnableMfaCommand cmd, CancellationToken ct)
    {
        var user = await users.GetByIdAsync(cmd.UserId, ct);
        if (user is null) return Result.Failure<EnableMfaResponse>(Error.NotFound());

        var secret = totp.GenerateSecret();
        var encrypted = protector.Protect(secret);
        user.EnableMfa(encrypted);
        await uow.SaveChangesAsync(ct);

        var uri = totp.GetQrCodeUri(user.Email, secret);
        return Result.Success(new EnableMfaResponse(secret, uri));
    }
}
