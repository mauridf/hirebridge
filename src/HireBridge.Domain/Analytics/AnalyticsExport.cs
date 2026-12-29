using HireBridge.Domain.Common;

namespace HireBridge.Domain.Analytics;

/// <summary>
/// Solicitação de exportação de relatório analítico da empresa.
/// </summary>
public sealed class AnalyticsExport : Entity
{
    public Guid CompanyId { get; private set; }
    public Guid RequestedBy { get; private set; }
    public string ReportType { get; private set; } = default!;
    public string PeriodFrom { get; private set; } = default!;
    public string PeriodTo { get; private set; } = default!;
    public string Format { get; private set; } = "csv";
    public string Status { get; private set; } = "pending";
    public string? FileName { get; private set; }
    public string? DownloadUrl { get; private set; }
    public long? SizeBytes { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime? ExpiresAt { get; private set; }
    public DateTime? CompletedAt { get; private set; }

    private AnalyticsExport() { }

    public static AnalyticsExport Create(Guid companyId, Guid requestedBy, string reportType,
        string periodFrom, string periodTo, string format)
        => new()
        {
            CompanyId = companyId,
            RequestedBy = requestedBy,
            ReportType = reportType,
            PeriodFrom = periodFrom,
            PeriodTo = periodTo,
            Format = format,
            Status = "pending",
            ExpiresAt = DateTime.UtcNow.AddDays(15)
        };

    public void MarkReady(string fileName, string downloadUrl, long sizeBytes)
    {
        Status = "ready";
        FileName = fileName;
        DownloadUrl = downloadUrl;
        SizeBytes = sizeBytes;
        CompletedAt = DateTime.UtcNow;
    }

    public void MarkFailed()
    {
        Status = "failed";
        CompletedAt = DateTime.UtcNow;
    }
}
