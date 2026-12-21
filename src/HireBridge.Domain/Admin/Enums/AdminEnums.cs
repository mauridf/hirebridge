namespace HireBridge.Domain.Admin.Enums;

public enum ModerationStatus
{
    Open = 0,
    Reviewing = 1,
    Resolved = 2,
    Dismissed = 3
}

public enum LgpdRequestType
{
    Access = 0,
    Export = 1,
    Delete = 2,
    Anonymize = 3,
    Correct = 4
}

public enum LgpdRequestStatus
{
    Pending = 0,
    Processing = 1,
    Completed = 2,
    Rejected = 3
}

public enum ModerationEntityType
{
    Job = 0,
    Company = 1,
    CandidatePage = 2
}
