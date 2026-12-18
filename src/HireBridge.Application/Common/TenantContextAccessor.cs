namespace HireBridge.Application.Common;

public sealed class TenantContextAccessor : ITenantContextAccessor
{
    private TenantContext _current = new();

    public ITenantContext Current => _current;

    public void Set(TenantContext context) => _current = context;
}
