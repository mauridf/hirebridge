using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Candidates;

/// <summary>
/// Currículo ATS. Alinhado a candidate.candidate_resumes (MODELAGEM_BANCO seção 5.4).
/// A geração PDF/DOCX e o score ATS são implementados na E12.
/// </summary>
public sealed class CandidateResume : AggregateRoot
{
    public Guid UserId { get; private set; }
    public string Name { get; private set; } = default!;
    public string Template { get; private set; } = "classic";
    public Guid? TargetJobId { get; private set; }
    public string ContentJson { get; private set; } = "{}";
    public ResumeStatus Status { get; private set; } = ResumeStatus.Draft;
    public short? AtsScore { get; private set; }
    public string? AtsReportJson { get; private set; }
    public Guid? PdfFileId { get; private set; }
    public Guid? DocxFileId { get; private set; }
    public bool IsPrimary { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private CandidateResume() { }

    public static CandidateResume Create(Guid userId, string name, string template, Guid? targetJobId, string contentJson)
    {
        return new CandidateResume
        {
            UserId = userId,
            Name = name.Trim(),
            Template = string.IsNullOrWhiteSpace(template) ? "classic" : template,
            TargetJobId = targetJobId,
            ContentJson = string.IsNullOrWhiteSpace(contentJson) ? "{}" : contentJson,
            Status = ResumeStatus.Draft
        };
    }

    public void UpdateContent(string name, string template, Guid? targetJobId, string contentJson)
    {
        Name = name.Trim();
        Template = string.IsNullOrWhiteSpace(template) ? "classic" : template;
        TargetJobId = targetJobId;
        ContentJson = string.IsNullOrWhiteSpace(contentJson) ? "{}" : contentJson;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetStatus(ResumeStatus status) { Status = status; UpdatedAt = DateTime.UtcNow; }
    public void SetAts(short? score, string? reportJson) { AtsScore = score; AtsReportJson = reportJson; UpdatedAt = DateTime.UtcNow; }
    public void SetFiles(Guid? pdfFileId, Guid? docxFileId) { PdfFileId = pdfFileId; DocxFileId = docxFileId; UpdatedAt = DateTime.UtcNow; }
    public void SetPrimary(bool isPrimary) { IsPrimary = isPrimary; UpdatedAt = DateTime.UtcNow; }
}
