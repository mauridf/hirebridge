using HireBridge.Domain.Common;

namespace HireBridge.Domain.Companies;

/// <summary>
/// Candidato segue a empresa (para alertas de vagas). Alinhado a company.company_follows.
/// </summary>
public sealed class CompanyFollow : Entity
{
    public Guid UserId { get; private set; }
    public Guid CompanyId { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private CompanyFollow() { }

    public static CompanyFollow Create(Guid userId, Guid companyId)
        => new() { UserId = userId, CompanyId = companyId };
}
