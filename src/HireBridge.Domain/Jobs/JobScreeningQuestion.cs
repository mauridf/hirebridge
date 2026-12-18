using HireBridge.Domain.Common;
using HireBridge.Domain.Jobs.Enums;

namespace HireBridge.Domain.Jobs;

public sealed class JobScreeningQuestion : Entity
{
    public Guid JobId { get; private set; }
    public string Question { get; private set; } = default!;
    public ScreeningQuestionKind Kind { get; private set; }
    public string? Options { get; private set; }
    public bool IsRequired { get; private set; }
    public bool IsKnockout { get; private set; }
    public string? ExpectedAnswer { get; private set; }
    public int SortOrder { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private JobScreeningQuestion() { }

    public static JobScreeningQuestion Create(Guid jobId, string question, ScreeningQuestionKind kind, string? options,
        bool isRequired, bool isKnockout, string? expectedAnswer, int sortOrder)
    {
        return new JobScreeningQuestion
        {
            JobId = jobId,
            Question = question.Trim(),
            Kind = kind,
            Options = options,
            IsRequired = isRequired,
            IsKnockout = isKnockout,
            ExpectedAnswer = expectedAnswer,
            SortOrder = sortOrder
        };
    }
}
