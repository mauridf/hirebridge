namespace HireBridge.Domain.Ats.Enums;

public enum ApplicationStatus
{
    Received = 0,
    Screening = 1,
    Interview = 2,
    Offer = 3,
    Hired = 4,
    Rejected = 5,
    Withdrawn = 6,
    TalentPool = 7
}

public enum ApplicationSource
{
    LandingPage = 0,
    Search = 1,
    Direct = 2,
    Referral = 3,
    AiMatch = 4,
    Import = 5,
    TalentPool = 6
}
