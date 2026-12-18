using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;

namespace HireBridge.Domain.Companies;

/// <summary>
/// Vínculo usuário ↔ empresa com papel. Alinhado a company.company_memberships.
/// </summary>
public sealed class CompanyMembership : Entity
{
    public Guid UserId { get; private set; }
    public Guid CompanyId { get; private set; }
    public CompanyRole Role { get; private set; }
    public string Status { get; private set; } = "active"; // active | suspended | removed
    public Guid? InvitedBy { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private CompanyMembership() { }

    public static CompanyMembership Create(Guid userId, Guid companyId, CompanyRole role, Guid? invitedBy = null)
    {
        return new CompanyMembership
        {
            UserId = userId,
            CompanyId = companyId,
            Role = role,
            Status = "active",
            InvitedBy = invitedBy
        };
    }

    public void ChangeRole(CompanyRole role)
    {
        Role = role;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Remove()
    {
        Status = "removed";
        UpdatedAt = DateTime.UtcNow;
    }

    public bool IsActive() => Status == "active";
}
