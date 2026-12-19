using HireBridge.Domain.Common;

namespace HireBridge.Domain.Ats;

public sealed class InterviewFeedback : Entity
{
    public Guid InterviewId { get; private set; }
    public Guid InterviewerId { get; private set; }
    public string ScorecardJson { get; private set; } = "{}";
    public string? Recommendation { get; private set; }
    public string? Notes { get; private set; }
    public DateTime? SubmittedAt { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private InterviewFeedback() { }

    public static InterviewFeedback Create(Guid interviewId, Guid interviewerId, string scorecardJson, string? recommendation, string? notes)
    {
        return new InterviewFeedback
        {
            InterviewId = interviewId,
            InterviewerId = interviewerId,
            ScorecardJson = string.IsNullOrWhiteSpace(scorecardJson) ? "{}" : scorecardJson,
            Recommendation = recommendation,
            Notes = notes,
            SubmittedAt = DateTime.UtcNow
        };
    }

    public void Update(string scorecardJson, string? recommendation, string? notes)
    {
        ScorecardJson = string.IsNullOrWhiteSpace(scorecardJson) ? "{}" : scorecardJson;
        Recommendation = recommendation;
        Notes = notes;
        SubmittedAt = DateTime.UtcNow;
    }
}
