using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Candidates;

public sealed class CandidateDocument : Entity
{
    public Guid UserId { get; private set; }
    public DocumentKind Kind { get; private set; }
    public Guid FileId { get; private set; }
    public string? OriginalName { get; private set; }
    public string? ParsedText { get; private set; }
    public string? ParsedData { get; private set; }
    public bool IsPrimary { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private CandidateDocument() { }

    public static CandidateDocument Create(Guid userId, DocumentKind kind, Guid fileId, string? originalName)
    {
        return new CandidateDocument
        {
            UserId = userId,
            Kind = kind,
            FileId = fileId,
            OriginalName = originalName
        };
    }

    public void SetParsed(string? parsedText, string? parsedData)
    {
        ParsedText = parsedText;
        ParsedData = parsedData;
    }
}
