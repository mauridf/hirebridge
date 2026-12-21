namespace HireBridge.Domain.Ai.Enums;

public enum AiRunStatus
{
    Success = 0,
    Failed = 1,
    Timeout = 2,
    Blocked = 3
}

public enum AiArtifactStatus
{
    Draft = 0,
    Accepted = 1,
    Discarded = 2
}

public enum AiFeature
{
    JobDescription = 0,
    ScreeningQuestions = 1,
    ResumeAnalysis = 2,
    ResumeTailor = 3,
    CoverLetter = 4,
    MatchExplanation = 5,
    CandidateSummary = 6,
    InterviewKit = 7,
    CareerChat = 8,
    BiasCheck = 9
}
