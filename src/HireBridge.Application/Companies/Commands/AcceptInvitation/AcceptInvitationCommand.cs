using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Identity;
using MediatR;

namespace HireBridge.Application.Companies.Commands.AcceptInvitation;

public sealed record AcceptInvitationCommand(string Token, string FullName, string Password)
    : IRequest<Result<AcceptInvitationResponse>>;

public sealed record AcceptInvitationResponse(Guid UserId, string Email, Guid CompanyId, string AccessToken, int ExpiresIn);

public sealed class AcceptInvitationValidator : AbstractValidator<AcceptInvitationCommand>
{
    public AcceptInvitationValidator()
    {
        RuleFor(x => x.Token).NotEmpty();
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Password).NotEmpty().MinimumLength(10).MaximumLength(128);
    }
}

public sealed class AcceptInvitationHandler(
    ICompanyInvitationRepository invitations,
    IUserRepository users,
    ICompanyMembershipRepository memberships,
    ISessionRepository sessions,
    IPasswordHasher passwordHasher,
    IAccessTokenService accessTokens,
    IRefreshTokenService refreshTokens,
    IUnitOfWork uow)
    : IRequestHandler<AcceptInvitationCommand, Result<AcceptInvitationResponse>>
{
    public async Task<Result<AcceptInvitationResponse>> Handle(AcceptInvitationCommand cmd, CancellationToken ct)
    {
        var hash = refreshTokens.Hash(cmd.Token);
        var invitation = await invitations.GetByTokenHashAsync(hash, ct);

        if (invitation is null || !invitation.IsValid())
            return Result.Failure<AcceptInvitationResponse>(Error.Validation("Convite inválido ou expirado.", "INVALID_TOKEN"));

        var user = await users.GetByEmailAsync(invitation.Email, ct);
        if (user is null)
        {
            user = User.CreateCandidate(cmd.FullName, invitation.Email, passwordHasher.Hash(cmd.Password), null);
            user.MarkEmailVerified();
            await users.AddAsync(user, ct);
        }

        var existing = await memberships.GetAsync(user.Id, invitation.CompanyId, ct);
        if (existing is null)
            await memberships.AddAsync(CompanyMembership.Create(user.Id, invitation.CompanyId, invitation.Role, invitation.InvitedBy), ct);

        invitation.MarkAccepted();

        var refreshToken = refreshTokens.Create();
        var session = Session.Create(user.Id, refreshTokens.Hash(refreshToken), DateTime.UtcNow.AddDays(7), null, null, invitation.CompanyId);
        await sessions.AddAsync(session, ct);

        await uow.SaveChangesAsync(ct);

        var accessToken = accessTokens.CreateAccessToken(user.Id, user.Email, invitation.Role.ToString().ToLowerInvariant(), invitation.CompanyId, user.IsSuperAdmin, session.Id);

        return Result.Success(new AcceptInvitationResponse(user.Id, user.Email, invitation.CompanyId, accessToken, 900));
    }
}
