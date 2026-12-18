namespace HireBridge.Domain.Jobs.Enums;

public enum Seniority
{
    Estagio = 0,
    Junior = 1,
    Pleno = 2,
    Senior = 3,
    Especialista = 4,
    Lideranca = 5
}

public enum EducationLevel
{
    Fundamental = 0,
    Medio = 1,
    Tecnico = 2,
    SuperiorIncompleto = 3,
    Superior = 4,
    Pos = 5,
    Mestrado = 6,
    Doutorado = 7,
    Livre = 8
}

public enum WorkModel
{
    Onsite = 0,
    Hybrid = 1,
    Remote = 2
}

public enum WorkPeriod
{
    FullTime = 0,
    PartTime = 1,
    Night = 2,
    Shift = 3,
    Flexible = 4,
    Rota = 5
}

public enum ContractType
{
    Clt = 0,
    Pj = 1,
    Internship = 2,
    Apprentice = 3,
    Temporary = 4,
    Freelance = 5,
    Cooperative = 6
}

public enum JobVisibility
{
    Public = 0,
    Unlisted = 1
}

public enum StageKind
{
    Screening = 0,
    Interview = 1,
    Assessment = 2,
    Offer = 3,
    Hired = 4,
    Rejected = 5,
    TalentPool = 6
}

public enum ScreeningQuestionKind
{
    Text = 0,
    SingleChoice = 1,
    MultiChoice = 2,
    Boolean = 3,
    Number = 4
}
