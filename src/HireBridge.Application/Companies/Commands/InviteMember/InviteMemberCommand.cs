using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Application.Notify.Abstractions;
using HireBridge.Application.Notify.Common;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Content;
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
    ICompanyRepository companies,
    IRefreshTokenService refreshTokens,
    INotificationService notifications,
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

        var company = await companies.GetByIdAsync(cmd.CompanyId, ct);
        var companyName = company?.TradeName ?? "sua empresa";
        var acceptUrl = $"https://hirebridge.com.br/convites/aceitar?token={Uri.EscapeDataString(token)}";

        await notifications.NotifyAsync(new NotificationRequest(
            cmd.UserId, "invitation.sent", "Convite enviado",
            $"Convite enviado para {cmd.Email}.",
            null, null, cmd.Email,
            EmailTemplates.Invitation(companyName, cmd.Role.ToString(), acceptUrl).ToEmailTemplate("invitation")), ct);

        return Result.Success(new InviteMemberResponse(invitation.Id, invitation.Email, invitation.ExpiresAt));
    }
}
