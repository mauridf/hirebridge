using HireBridge.Domain.Common;

namespace HireBridge.Domain.Integrations;

/// <summary>
/// Chave de API da empresa (plano Scale). Armazena apenas o hash SHA-256 da chave.
/// </summary>
public sealed class CompanyApiKey : Entity
{
    public Guid CompanyId { get; private set; }
    public string Name { get; private set; } = default!;
    public string Prefix { get; private set; } = default!;
    public string KeyHash { get; private set; } = default!;
    public string ScopesJson { get; private set; } = "[]";
    public string Status { get; private set; } = "active";
    public Guid CreatedBy { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime? LastUsedAt { get; private set; }
    public DateTime? RevokedAt { get; private set; }

    private CompanyApiKey() { }

    public static CompanyApiKey Create(Guid companyId, string name, string prefix, string keyHash, string scopesJson, Guid createdBy)
        => new()
        {
            CompanyId = companyId,
            Name = name.Trim(),
            Prefix = prefix,
            KeyHash = keyHash,
            ScopesJson = string.IsNullOrWhiteSpace(scopesJson) ? "[]" : scopesJson,
            CreatedBy = createdBy,
            Status = "active"
        };

    public void Revoke()
    {
        Status = "revoked";
        RevokedAt = DateTime.UtcNow;
    }

    public void Touch() => LastUsedAt = DateTime.UtcNow;
}
