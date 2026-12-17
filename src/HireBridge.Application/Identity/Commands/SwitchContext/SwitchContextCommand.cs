using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Identity.Commands.SwitchContext;

public sealed record SwitchContextCommand(Guid UserId, Guid CompanyId, Guid SessionId) : IRequest<Result<SwitchContextResponse>>;

public sealed record SwitchContextResponse(string AccessToken, int ExpiresIn);

public sealed class SwitchContextHandler(
    IUserRepository users,
    IAccessTokenService accessTokens)
    : IRequestHandler<SwitchContextCommand, Result<SwitchContextResponse>>
{
    public async Task<Result<SwitchContextResponse>> Handle(SwitchContextCommand cmd, CancellationToken ct)
    {
        var user = await users.GetByIdAsync(cmd.UserId, ct);
        if (user is null) return Result.Failure<SwitchContextResponse>(Error.NotFound());

        // A validação de membership será adicionada na E07 (Companies)
        var accessToken = accessTokens.CreateAccessToken(user.Id, user.Email, "owner", cmd.CompanyId, user.IsSuperAdmin, cmd.SessionId);
        return Result.Success(new SwitchContextResponse(accessToken, 900));
    }
}
