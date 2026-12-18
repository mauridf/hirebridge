using HireBridge.Domain.Common;

namespace HireBridge.Domain.Candidates;

public sealed class CandidateCertification : Entity
{
    public Guid UserId { get; private set; }
    public string Name { get; private set; } = default!;
    public string? Issuer { get; private set; }
    public DateOnly? IssueDate { get; private set; }
    public DateOnly? ExpiryDate { get; private set; }
    public string? CredentialUrl { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private CandidateCertification() { }

    public static CandidateCertification Create(Guid userId, string name, string? issuer, DateOnly? issueDate, DateOnly? expiryDate, string? credentialUrl)
    {
        return new CandidateCertification
        {
            UserId = userId,
            Name = name.Trim(),
            Issuer = issuer,
            IssueDate = issueDate,
            ExpiryDate = expiryDate,
            CredentialUrl = credentialUrl
        };
    }
}
