namespace HireBridge.Application.Lgpd.Abstractions;

public interface IDataExportService
{
    Task<DataExportResult> ExportAsync(Guid userId, CancellationToken ct = default);
}

public sealed record DataExportResult(byte[] JsonBytes, byte[] PdfBytes, string FileName);
