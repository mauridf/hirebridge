using HireBridge.Domain.Common;

namespace HireBridge.Domain.Integrations;

/// <summary>
/// Conexão de integração da empresa (Google Calendar, Outlook, SMTP, Slack...).
/// </summary>
public sealed class IntegrationConnection : Entity
{
    public Guid CompanyId { get; private set; }
    public string Kind { get; private set; } = default!;
    public string Status { get; private set; } = "disconnected";
    public string? Account { get; private set; }
    public string MetadataJson { get; private set; } = "{}";
    public DateTime? LastSyncAt { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private IntegrationConnection() { }

    public static IntegrationConnection Create(Guid companyId, string kind, string? account = null, string metadataJson = "{}")
        => new()
        {
            CompanyId = companyId,
            Kind = kind.Trim().ToLowerInvariant(),
            Account = account,
            MetadataJson = string.IsNullOrWhiteSpace(metadataJson) ? "{}" : metadataJson
        };

    public void Connect(string? account, string? metadataJson = null)
    {
        Status = "connected";
        if (!string.IsNullOrWhiteSpace(account)) Account = account;
        if (!string.IsNullOrWhiteSpace(metadataJson)) MetadataJson = metadataJson;
        LastSyncAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Disconnect()
    {
        Status = "disconnected";
        UpdatedAt = DateTime.UtcNow;
    }

    public void MarkSynced()
    {
        LastSyncAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }
}
