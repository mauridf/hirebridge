using System.Data.Common;
using HireBridge.Application.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace HireBridge.Infrastructure.Persistence.Interceptors;

/// <summary>
/// Executa SET LOCAL app.user_id / app.company_id / app.is_superadmin
/// no início de cada transação, para as políticas de RLS do PostgreSQL.
/// </summary>
public sealed class TenantSessionInterceptor(ITenantContextAccessor accessor)
    : DbTransactionInterceptor
{
    public override async ValueTask<DbTransaction> TransactionStartedAsync(
        DbConnection connection,
        TransactionEndEventData eventData,
        DbTransaction transaction,
        CancellationToken cancellationToken)
    {
        await ApplySessionAsync(connection, transaction, cancellationToken);
        return await base.TransactionStartedAsync(connection, eventData, transaction, cancellationToken);
    }

    public override DbTransaction TransactionStarted(
        DbConnection connection,
        TransactionEndEventData eventData,
        DbTransaction transaction)
    {
        ApplySession(connection, transaction);
        return base.TransactionStarted(connection, eventData, transaction);
    }

    private async Task ApplySessionAsync(DbConnection connection, DbTransaction transaction, CancellationToken ct)
    {
        var ctx = accessor.Current;
        await using var cmd = connection.CreateCommand();
        cmd.Transaction = transaction;
        cmd.CommandText = BuildSql(ctx);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    private void ApplySession(DbConnection connection, DbTransaction transaction)
    {
        var ctx = accessor.Current;
        using var cmd = connection.CreateCommand();
        cmd.Transaction = transaction;
        cmd.CommandText = BuildSql(ctx);
        cmd.ExecuteNonQuery();
    }

    private static string BuildSql(ITenantContext ctx)
    {
        var userId = ctx.UserId?.ToString() ?? "";
        var companyId = ctx.CompanyId?.ToString() ?? "";
        var isSuper = ctx.IsSuperAdmin ? "true" : "false";

        // SET LOCAL vale só para a transação atual (não vaza entre requisições).
        return $"""
            SET LOCAL app.user_id = '{userId}';
            SET LOCAL app.company_id = '{companyId}';
            SET LOCAL app.is_superadmin = '{isSuper}';
            """;
    }
}
