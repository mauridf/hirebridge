using HireBridge.Domain.Ats.Enums;
using HireBridge.Domain.Common;
using HireBridge.Domain.Jobs;

namespace HireBridge.Domain.Ats;

/// <summary>
/// Candidatura. Alinhado a ats.applications (MODELAGEM_BANCO seção 5.5).
/// </summary>
public sealed class Application : AggregateRoot
{
    public Guid JobId { get; private set; }
    public Guid CompanyId { get; private set; }
    public Guid CandidateId { get; private set; }
    public Guid? StageId { get; private set; }
    public ApplicationStatus Status { get; private set; } = ApplicationStatus.Received;
    public ApplicationSource Source { get; private set; } = ApplicationSource.Direct;
    public Guid? ResumeId { get; private set; }
    public string? CoverLetter { get; private set; }
    public short? MatchScore { get; private set; }
    public string? MatchBreakdownJson { get; private set; }
    public string? RejectionReason { get; private set; }
    public Guid? RejectedBy { get; private set; }
    public DateTime? RejectedAt { get; private set; }
    public DateTime? WithdrawnAt { get; private set; }
    public DateTime? HiredAt { get; private set; }
    public DateTime AppliedAt { get; private set; } = DateTime.UtcNow;
    public DateTime LastStageAt { get; private set; } = DateTime.UtcNow;
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    public DateTime? SlaDueAt { get; private set; }
    public int Priority { get; private set; } = 0;

    private readonly List<ApplicationAnswer> _answers = [];
    public IReadOnlyList<ApplicationAnswer> Answers => _answers.AsReadOnly();

    private readonly List<ApplicationEvent> _events = [];
    public IReadOnlyList<ApplicationEvent> Events => _events.AsReadOnly();

    private readonly List<ApplicationNote> _notes = [];
    public IReadOnlyList<ApplicationNote> Notes => _notes.AsReadOnly();

    private Application() { }

    public static Application Create(
        Guid jobId,
        Guid companyId,
        Guid candidateId,
        Guid? stageId,
        ApplicationSource source,
        Guid? resumeId,
        string? coverLetter,
        short? matchScore,
        string? matchBreakdownJson)
    {
        var app = new Application
        {
            JobId = jobId,
            CompanyId = companyId,
            CandidateId = candidateId,
            StageId = stageId,
            Status = ApplicationStatus.Received,
            Source = source,
            ResumeId = resumeId,
            CoverLetter = coverLetter,
            MatchScore = matchScore,
            MatchBreakdownJson = matchBreakdownJson
        };
        app.AddEvent(ApplicationEvent.Create(app.Id, "application.created", null, null, null, null, null, null, null));
        return app;
    }

    public void AddAnswer(Guid questionId, string answerJson)
    {
        _answers.Add(ApplicationAnswer.Create(Id, questionId, answerJson));
    }

    public void AddEvent(ApplicationEvent ev) => _events.Add(ev);

    public void MoveToStage(Guid? newStageId, int? newStageSlaDays, string? fromStatus, string? toStatus, Guid? actorId, string? note)
    {
        var oldStage = StageId;
        StageId = newStageId;
        if (!string.IsNullOrWhiteSpace(toStatus) && Enum.TryParse<ApplicationStatus>(toStatus, true, out var st))
            Status = st;
        LastStageAt = DateTime.UtcNow;
        SlaDueAt = newStageSlaDays.HasValue ? DateTime.UtcNow.AddDays(newStageSlaDays.Value) : null;
        UpdatedAt = DateTime.UtcNow;
        AddEvent(ApplicationEvent.Create(Id, "stage.changed", fromStatus, toStatus, oldStage, newStageId, actorId, note, null));
    }

    public Result Reject(string reason, string? reasonCode, Guid rejectedBy)
    {
        if (Status is ApplicationStatus.Hired or ApplicationStatus.Rejected or ApplicationStatus.Withdrawn)
            return Result.Failure(Error.Validation("Não é possível reprovar candidatura encerrada.", "APPLICATION_CLOSED"));
        if (string.IsNullOrWhiteSpace(reason))
            return Result.Failure(Error.Validation("Motivo de reprovação é obrigatório.", "VALIDATION_ERROR"));

        Status = ApplicationStatus.Rejected;
        RejectionReason = reason;
        RejectedBy = rejectedBy;
        RejectedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
        AddEvent(ApplicationEvent.Create(Id, "application.rejected", null, "rejected", StageId, StageId, rejectedBy, reason, reasonCode));
        return Result.Success();
    }

    public Result Withdraw()
    {
        if (Status is ApplicationStatus.Hired or ApplicationStatus.Withdrawn or ApplicationStatus.Rejected)
            return Result.Failure(Error.Validation("Não é possível desistir de candidatura encerrada.", "APPLICATION_CLOSED"));
        Status = ApplicationStatus.Withdrawn;
        WithdrawnAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
        AddEvent(ApplicationEvent.Create(Id, "application.withdrawn", null, "withdrawn", StageId, StageId, null, null, null));
        return Result.Success();
    }

    public Result Hire(Guid hiredBy)
    {
        if (Status is ApplicationStatus.Hired)
            return Result.Failure(Error.Validation("Candidatura já contratada.", "APPLICATION_CLOSED"));
        Status = ApplicationStatus.Hired;
        HiredAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
        AddEvent(ApplicationEvent.Create(Id, "application.hired", null, "hired", StageId, StageId, hiredBy, null, null));
        return Result.Success();
    }

    public void MoveToTalentPool(Guid byUserId)
    {
        Status = ApplicationStatus.TalentPool;
        UpdatedAt = DateTime.UtcNow;
        AddEvent(ApplicationEvent.Create(Id, "application.talent_pool", null, "talent_pool", StageId, StageId, byUserId, null, null));
    }

    public void AddNote(Guid authorId, string body)
    {
        _notes.Add(ApplicationNote.Create(Id, authorId, body));
    }

    public void SetSlaDueAt(DateTime? dueAt)
    {
        SlaDueAt = dueAt;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetPriority(int priority)
    {
        Priority = priority;
        UpdatedAt = DateTime.UtcNow;
    }

    public bool IsSlaOverdue() => SlaDueAt.HasValue && SlaDueAt.Value < DateTime.UtcNow;

    public int? SlaDaysRemaining()
    {
        if (!SlaDueAt.HasValue) return null;
        var diff = SlaDueAt.Value - DateTime.UtcNow;
        return (int)Math.Ceiling(diff.TotalDays);
    }

    public void AnonymizeForLgpd()
    {
        CoverLetter = null;
        MatchBreakdownJson = null;
        RejectionReason = "anonimizado";
        UpdatedAt = DateTime.UtcNow;
    }
}
