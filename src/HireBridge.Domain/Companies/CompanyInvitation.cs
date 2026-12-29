using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;

namespace HireBridge.Domain.Companies;

/// <summary>
/// Convite de equipe. Alinhado a company.company_invitations.
/// </summary>
public sealed class CompanyInvitation : Entity
{
    public Guid CompanyId { get; private set; }
    public string Email { get; private set; } = default!;
    public CompanyRole Role { get; private set; }
    public string TokenHash { get; private set; } = default!;
    public Guid InvitedBy { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public DateTime? AcceptedAt { get; private set; }
    public InvitationStatus Status { get; private set; } = InvitationStatus.Pending;
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private CompanyInvitation() { }

    public static CompanyInvitation Create(
        Guid companyId,
        string email,
        CompanyRole role,
        string tokenHash,
        Guid invitedBy,
        DateTime expiresAt)
    {
        return new CompanyInvitation
        {
            CompanyId = companyId,
            Email = email.Trim().ToLowerInvariant(),
            Role = role,
            TokenHash = tokenHash,
            InvitedBy = invitedBy,
            ExpiresAt = expiresAt,
            Status = InvitationStatus.Pending
        };
    }

    public bool IsValid() => Status == InvitationStatus.Pending && ExpiresAt > DateTime.UtcNow;

    public void MarkAccepted()
    {
        Status = InvitationStatus.Accepted;
        AcceptedAt = DateTime.UtcNow;
    }

    public void Revoke()
    {
        Status = InvitationStatus.Revoked;
    }

    public void Renew(DateTime expiresAt)
    {
        if (Status != InvitationStatus.Pending) return;
        ExpiresAt = expiresAt;
    }
}
