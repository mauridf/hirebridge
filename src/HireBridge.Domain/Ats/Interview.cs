using HireBridge.Domain.Ats.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Ats;

/// <summary>
/// Entrevista. Alinhado a ats.interviews (MODELAGEM_BANCO seção 5.5).
/// </summary>
public sealed class Interview : AggregateRoot
{
    public Guid ApplicationId { get; private set; }
    public Guid CompanyId { get; private set; }
    public string Title { get; private set; } = default!;
    public InterviewKind Kind { get; private set; }
    public DateTime ScheduledAt { get; private set; }
    public int DurationMin { get; private set; }
    public InterviewModality Modality { get; private set; }
    public string? Location { get; private set; }
    public string? MeetingUrl { get; private set; }
    public InterviewStatus Status { get; private set; } = InterviewStatus.Scheduled;
    public Guid CreatedBy { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private readonly List<InterviewFeedback> _feedbacks = [];
    public IReadOnlyList<InterviewFeedback> Feedbacks => _feedbacks.AsReadOnly();

    private Interview() { }

    public static Interview Create(
        Guid applicationId, Guid companyId, string title, InterviewKind kind,
        DateTime scheduledAt, int durationMin, InterviewModality modality,
        string? location, string? meetingUrl, Guid createdBy)
    {
        return new Interview
        {
            ApplicationId = applicationId,
            CompanyId = companyId,
            Title = title.Trim(),
            Kind = kind,
            ScheduledAt = scheduledAt,
            DurationMin = durationMin,
            Modality = modality,
            Location = location,
            MeetingUrl = meetingUrl,
            Status = InterviewStatus.Scheduled,
            CreatedBy = createdBy
        };
    }

    public Result Reschedule(DateTime newScheduledAt, int newDurationMin, string? newMeetingUrl)
    {
        if (Status is InterviewStatus.Completed or InterviewStatus.Canceled)
            return Result.Failure(Error.Validation("Não é possível reagendar entrevista encerrada.", "INTERVIEW_CLOSED"));
        ScheduledAt = newScheduledAt;
        DurationMin = newDurationMin;
        if (!string.IsNullOrWhiteSpace(newMeetingUrl)) MeetingUrl = newMeetingUrl;
        UpdatedAt = DateTime.UtcNow;
        return Result.Success();
    }

    public Result Cancel()
    {
        if (Status is InterviewStatus.Completed or InterviewStatus.Canceled)
            return Result.Failure(Error.Validation("Entrevista já encerrada.", "INTERVIEW_CLOSED"));
        Status = InterviewStatus.Canceled;
        UpdatedAt = DateTime.UtcNow;
        return Result.Success();
    }

    public Result Complete()
    {
        if (Status != InterviewStatus.Scheduled)
            return Result.Failure(Error.Validation("Só é possível concluir entrevista agendada.", "INTERVIEW_INVALID_TRANSITION"));
        Status = InterviewStatus.Completed;
        UpdatedAt = DateTime.UtcNow;
        return Result.Success();
    }

    public void AddFeedback(Guid interviewerId, string scorecardJson, string? recommendation, string? notes)
    {
        var existing = _feedbacks.FirstOrDefault(f => f.InterviewerId == interviewerId);
        if (existing is not null)
        {
            existing.Update(scorecardJson, recommendation, notes);
            return;
        }
        _feedbacks.Add(InterviewFeedback.Create(Id, interviewerId, scorecardJson, recommendation, notes));
        UpdatedAt = DateTime.UtcNow;
    }
}
