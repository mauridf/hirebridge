namespace HireBridge.Application.Common.Abstractions;

/// <summary>
/// Contrato cross-module para consultar dados básicos de empresa
/// (usado por Jobs, Applications, etc. sem acoplar aos repositórios de Company).
/// </summary>
public interface ICompanyDirectory
{
    Task<bool> ExistsAsync(Guid companyId, CancellationToken ct = default);
    Task<string?> GetTradeNameAsync(Guid companyId, CancellationToken ct = default);
}
