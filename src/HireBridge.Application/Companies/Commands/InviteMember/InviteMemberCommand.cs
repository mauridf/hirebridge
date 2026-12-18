using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Companies.Commands.InviteMember;

public sealed record InviteMemberCommand(
    Guid UserId,
    Guid CompanyId,
    string Email,
    CompanyRole Role) : IRequest<Result<InviteMemberResponse>>;

public sealed record InviteMemberResponse(Guid InvitationId, string Email, DateTime ExpiresAt);

public sealed class InviteMemberValidator : AbstractValidator<InviteMemberCommand>
{
    public InviteMemberValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(320);
        RuleFor(x => x.Role).IsInEnum();
    }
}

public sealed class InviteMemberHandler(
    ICompanyInvitationRepository invitations,
    IMembershipService membership,
    IRefreshTokenService refreshTokens,
    IEmailSender emailSender,
    IUnitOfWork uow)
    : IRequestHandler<InviteMemberCommand, Result<InviteMemberResponse>>
{
    public async Task<Result<InviteMemberResponse>> Handle(InviteMemberCommand cmd, CancellationToken ct)
    {
        await membership.EnsureRoleAsync(cmd.UserId, cmd.CompanyId, CompanyRole.Admin, ct);

        var token = refreshTokens.Create();
        var invitation = CompanyInvitation.Create(
            cmd.CompanyId, cmd.Email, cmd.Role, refreshTokens.Hash(token), cmd.UserId, DateTime.UtcNow.AddDays(7));

        await invitations.AddAsync(invitation, ct);
        await uow.SaveChangesAsync(ct);

        // E-mail de convite (stub em dev; real na E21)
        await emailSender.SendVerificationEmailAsync(cmd.Email, "Convite HireBridge", token, ct);

        return Result.Success(new InviteMemberResponse(invitation.Id, invitation.Email, invitation.ExpiresAt));
    }
}
