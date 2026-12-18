namespace HireBridge.Application.Common;

/// <summary>
/// Contexto do tenant (empresa ativa) e do usuário autenticado.
/// Preenchido pelo middleware a partir do JWT.
/// </summary>
public interface ITenantContext
{
    Guid? UserId { get; }
    Guid? CompanyId { get; }
    string? Role { get; }
    bool IsSuperAdmin { get; }
    Guid? SessionId { get; }
}

public sealed class TenantContext : ITenantContext
{
    public Guid? UserId { get; set; }
    public Guid? CompanyId { get; set; }
    public string? Role { get; set; }
    public bool IsSuperAdmin { get; set; }
    public Guid? SessionId { get; set; }
}

public interface ITenantContextAccessor
{
    ITenantContext Current { get; }
    void Set(TenantContext context);
}
