using HireBridge.Domain.Common;

namespace HireBridge.Domain.Ats;

public sealed class ApplicationAnswer : Entity
{
    public Guid ApplicationId { get; private set; }
    public Guid QuestionId { get; private set; }
    public string AnswerJson { get; private set; } = "null";
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private ApplicationAnswer() { }

    public static ApplicationAnswer Create(Guid applicationId, Guid questionId, string answerJson)
    {
        return new ApplicationAnswer
        {
            ApplicationId = applicationId,
            QuestionId = questionId,
            AnswerJson = string.IsNullOrWhiteSpace(answerJson) ? "null" : answerJson
        };
    }
}
