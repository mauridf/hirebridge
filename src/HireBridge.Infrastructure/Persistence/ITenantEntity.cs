namespace HireBridge.Infrastructure.Persistence;

/// <summary>
/// Marca entidades que pertencem a uma empresa (tenant).
/// O EF Core aplica query filter global por CompanyId.
/// </summary>
public interface ITenantEntity
{
    Guid CompanyId { get; }
}
