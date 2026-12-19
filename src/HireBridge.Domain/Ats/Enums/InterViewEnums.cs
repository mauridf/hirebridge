namespace HireBridge.Domain.Ats.Enums;

public enum InterviewKind
{
    Screening = 0,
    Hr = 1,
    Technical = 2,
    Panel = 3,
    Final = 4
}

public enum InterviewModality
{
    Remote = 0,
    Onsite = 1,
    Phone = 2
}

public enum InterviewStatus
{
    Scheduled = 0,
    Completed = 1,
    Canceled = 2,
    NoShow = 3
}
