namespace HireBridge.Application.Lgpd.Abstractions;

public interface IDataDeletionService
{
    Task DeleteAsync(Guid userId, CancellationToken ct = default);
}
