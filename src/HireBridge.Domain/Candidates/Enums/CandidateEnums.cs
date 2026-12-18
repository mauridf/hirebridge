namespace HireBridge.Domain.Candidates.Enums;

public enum CandidateVisibility
{
    Private = 0,
    AppliedOnly = 1,
    Public = 2
}

public enum Availability
{
    Immediate = 0,
    FifteenDays = 1,
    ThirtyDays = 2,
    SixtyDays = 3,
    NinetyDays = 4
}

public enum SkillLevel
{
    Basico = 0,
    Intermediario = 1,
    Avancado = 2,
    Especialista = 3
}

public enum LanguageProficiency
{
    Basico = 0,
    Intermediario = 1,
    Avancado = 2,
    Fluente = 3,
    Nativo = 4
}

public enum EducationStatus
{
    InProgress = 0,
    Completed = 1,
    Incomplete = 2
}

public enum DocumentKind
{
    Resume = 0,
    Portfolio = 1,
    Certificate = 2,
    Other = 3
}

public enum ResumeStatus
{
    Draft = 0,
    Ready = 1,
    Processing = 2,
    Failed = 3
}
