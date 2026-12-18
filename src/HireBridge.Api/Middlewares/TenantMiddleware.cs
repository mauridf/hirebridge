using System.Security.Claims;
using HireBridge.Application.Common;

namespace HireBridge.Api.Middlewares;

/// <summary>
/// Extrai as claims do JWT e preenche o TenantContext.
/// Não bloqueia requisições anônimas (endpoints públicos).
/// </summary>
public sealed class TenantMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context, ITenantContextAccessor accessor)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var tenant = new TenantContext
            {
                UserId = ParseGuid(context.User.FindFirstValue("sub")),
                CompanyId = ParseGuid(context.User.FindFirstValue("company_id")),
                Role = context.User.FindFirstValue("role"),
                IsSuperAdmin = string.Equals(
                    context.User.FindFirstValue("is_superadmin"),
                    "true",
                    StringComparison.OrdinalIgnoreCase),
                SessionId = ParseGuid(context.User.FindFirstValue("session_id"))
            };
            accessor.Set(tenant);
        }

        await next(context);
    }

    private static Guid? ParseGuid(string? value)
        => Guid.TryParse(value, out var g) ? g : null;
}
