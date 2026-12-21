using HireBridge.Domain.Common;
using HireBridge.Domain.Jobs.Enums;

namespace HireBridge.Domain.Jobs;

/// <summary>
/// Vaga. Alinhado a job.jobs (MODELAGEM_BANCO seção 5.3).
/// </summary>
public sealed class Job : AggregateRoot
{
    public Guid CompanyId { get; private set; }
    public Guid CreatedBy { get; private set; }
    public string Title { get; private set; } = default!;
    public string Slug { get; private set; } = default!;
    public string? Area { get; private set; }
    public string? Department { get; private set; }
    public Seniority Seniority { get; private set; }
    public EducationLevel EducationLevel { get; private set; }
    public WorkModel WorkModel { get; private set; }
    public WorkPeriod WorkPeriod { get; private set; }
    public ContractType ContractType { get; private set; }
    public string Description { get; private set; } = default!;
    public string? Responsibilities { get; private set; }
    public string? Requirements { get; private set; }
    public string? NiceToHave { get; private set; }
    public int? SalaryMinCents { get; private set; }
    public int? SalaryMaxCents { get; private set; }
    public string SalaryCurrency { get; private set; } = "BRL";
    public string SalaryPeriod { get; private set; } = "month";
    public bool SalaryVisible { get; private set; } = true;
    public int VacanciesCount { get; private set; } = 1;
    public bool IsPcd { get; private set; }
    public bool IsConfidential { get; private set; }
    public bool IsFeatured { get; private set; }
    public DateTime? FeaturedUntil { get; private set; }
    public JobStatus Status { get; private set; } = JobStatus.Draft;
    public JobVisibility Visibility { get; private set; } = JobVisibility.Public;
    public DateTime? PublishedAt { get; private set; }
    public DateTime? ExpiresAt { get; private set; }
    public DateTime? ClosedAt { get; private set; }
    public string ContactName { get; private set; } = default!;
    public string ContactEmail { get; private set; } = default!;
    public string? ContactPhone { get; private set; }
    public int? ApplyLimit { get; private set; }
    public bool RequireResume { get; private set; } = true;
    public bool RequireCoverLetter { get; private set; }
    public long ViewsCount { get; private set; }
    public long ApplicationsCount { get; private set; }
    public bool AiGenerated { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime? DeletedAt { get; private set; }

    public string? SearchVector { get; private set; }
    public float[]? Embedding { get; private set; }

    private readonly List<JobLocation> _locations = [];
    public IReadOnlyList<JobLocation> Locations => _locations.AsReadOnly();

    private readonly List<JobSkill> _skills = [];
    public IReadOnlyList<JobSkill> Skills => _skills.AsReadOnly();

    private readonly List<JobBenefit> _benefits = [];
    public IReadOnlyList<JobBenefit> Benefits => _benefits.AsReadOnly();

    private readonly List<JobScreeningQuestion> _screeningQuestions = [];
    public IReadOnlyList<JobScreeningQuestion> ScreeningQuestions => _screeningQuestions.AsReadOnly();

    private readonly List<JobStage> _stages = [];
    public IReadOnlyList<JobStage> Stages => _stages.AsReadOnly();

    private Job() { }

    public static Job Create(
        Guid companyId,
        Guid createdBy,
        string title,
        string area,
        Seniority seniority,
        EducationLevel educationLevel,
        WorkModel workModel,
        WorkPeriod workPeriod,
        ContractType contractType,
        string description,
        string? responsibilities,
        string? requirements,
        string? niceToHave,
        int? salaryMinCents,
        int? salaryMaxCents,
        bool salaryVisible,
        int vacanciesCount,
        bool isPcd,
        string contactName,
        string contactEmail,
        string? contactPhone)
    {
        var slug = Slugify(title);
        return new Job
        {
            CompanyId = companyId,
            CreatedBy = createdBy,
            Title = title.Trim(),
            Slug = slug,
            Area = area,
            Seniority = seniority,
            EducationLevel = educationLevel,
            WorkModel = workModel,
            WorkPeriod = workPeriod,
            ContractType = contractType,
            Description = description.Trim(),
            Responsibilities = responsibilities,
            Requirements = requirements,
            NiceToHave = niceToHave,
            SalaryMinCents = salaryMinCents,
            SalaryMaxCents = salaryMaxCents,
            SalaryVisible = salaryVisible,
            VacanciesCount = vacanciesCount,
            IsPcd = isPcd,
            ContactName = contactName.Trim(),
            ContactEmail = contactEmail.Trim().ToLowerInvariant(),
            ContactPhone = contactPhone,
            Status = JobStatus.Draft
        };
    }

    public void Update(
        string title,
        string? area,
        string? department,
        Seniority seniority,
        EducationLevel educationLevel,
        WorkModel workModel,
        WorkPeriod workPeriod,
        ContractType contractType,
        string description,
        string? responsibilities,
        string? requirements,
        string? niceToHave,
        int? salaryMinCents,
        int? salaryMaxCents,
        bool salaryVisible,
        int vacanciesCount,
        bool isPcd,
        bool isConfidential,
        string contactName,
        string contactEmail,
        string? contactPhone,
        bool requireResume,
        bool requireCoverLetter)
    {
        Title = title.Trim();
        Slug = Slugify(title);
        Area = area;
        Department = department;
        Seniority = seniority;
        EducationLevel = educationLevel;
        WorkModel = workModel;
        WorkPeriod = workPeriod;
        ContractType = contractType;
        Description = description.Trim();
        Responsibilities = responsibilities;
        Requirements = requirements;
        NiceToHave = niceToHave;
        SalaryMinCents = salaryMinCents;
        SalaryMaxCents = salaryMaxCents;
        SalaryVisible = salaryVisible;
        VacanciesCount = vacanciesCount;
        IsPcd = isPcd;
        IsConfidential = isConfidential;
        ContactName = contactName.Trim();
        ContactEmail = contactEmail.Trim().ToLowerInvariant();
        ContactPhone = contactPhone;
        RequireResume = requireResume;
        RequireCoverLetter = requireCoverLetter;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetLocation(string zipcode, string street, string? number, string? complement,
        string? district, string city, string state, string country, bool isRemoteAnywhere, decimal? latitude, decimal? longitude)
    {
        _locations.Clear();
        _locations.Add(JobLocation.Create(Id, zipcode, street, number, complement, district, city, state, country, isRemoteAnywhere, latitude, longitude, isPrimary: true));
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetSkills(IEnumerable<(Guid SkillId, bool IsRequired, decimal Weight, decimal? MinYears, string? Level)> skills)
    {
        _skills.Clear();
        foreach (var s in skills)
            _skills.Add(JobSkill.Create(Id, s.SkillId, s.IsRequired, s.Weight, s.MinYears, s.Level));
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetBenefits(IEnumerable<(string Name, string? Description, int? ValueCents, int SortOrder)> benefits)
    {
        _benefits.Clear();
        foreach (var b in benefits)
            _benefits.Add(JobBenefit.Create(Id, b.Name, b.Description, b.ValueCents, b.SortOrder));
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetStages(IEnumerable<(string Name, StageKind Kind, int SortOrder, int? SlaDays)> stages)
    {
        _stages.Clear();
        foreach (var s in stages)
            _stages.Add(JobStage.Create(Id, s.Name, s.Kind, s.SortOrder, s.SlaDays));
        UpdatedAt = DateTime.UtcNow;
    }

    public JobScreeningQuestion AddScreeningQuestion(string question, ScreeningQuestionKind kind, string? options, bool isRequired, bool isKnockout, string? expectedAnswer, int sortOrder)
    {
        var q = JobScreeningQuestion.Create(Id, question, kind, options, isRequired, isKnockout, expectedAnswer, sortOrder);
        _screeningQuestions.Add(q);
        UpdatedAt = DateTime.UtcNow;
        return q;
    }

    public void RemoveScreeningQuestion(Guid questionId)
    {
        _screeningQuestions.RemoveAll(q => q.Id == questionId);
        UpdatedAt = DateTime.UtcNow;
    }

    public Result Publish(DateTime now)
    {
        if (Status is not (JobStatus.Draft or JobStatus.Paused))
            return Result.Failure(Error.Validation("Transição inválida para publicação.", "JOB_INVALID_TRANSITION"));

        if (string.IsNullOrWhiteSpace(Title) || string.IsNullOrWhiteSpace(Description) || _stages.Count == 0)
            return Result.Failure(Error.Validation("Vaga incompleta para publicação.", "JOB_NOT_READY"));

        if (_locations.Count == 0 && WorkModel != WorkModel.Remote)
            return Result.Failure(Error.Validation("Vaga presencial/híbrida exige localização.", "JOB_NOT_READY"));

        if (SalaryMinCents.HasValue && SalaryMaxCents.HasValue && SalaryMinCents > SalaryMaxCents)
            return Result.Failure(Error.Validation("Salário mínimo não pode ser maior que o máximo.", "VALIDATION_ERROR"));

        Status = JobStatus.Published;
        PublishedAt ??= now;
        UpdatedAt = now;
        AddDomainEvent(new JobPublished(Id, CompanyId));
        return Result.Success();
    }

    public Result Pause()
    {
        if (Status != JobStatus.Published)
            return Result.Failure(Error.Validation("Só é possível pausar vaga publicada.", "JOB_INVALID_TRANSITION"));
        Status = JobStatus.Paused;
        UpdatedAt = DateTime.UtcNow;
        return Result.Success();
    }

    public Result Resume()
    {
        if (Status != JobStatus.Paused)
            return Result.Failure(Error.Validation("Só é possível reabrir vaga pausada.", "JOB_INVALID_TRANSITION"));
        Status = JobStatus.Published;
        UpdatedAt = DateTime.UtcNow;
        return Result.Success();
    }

    public Result Close()
    {
        if (Status is not (JobStatus.Published or JobStatus.Paused))
            return Result.Failure(Error.Validation("Só é possível encerrar vaga publicada ou pausada.", "JOB_INVALID_TRANSITION"));
        Status = JobStatus.Closed;
        ClosedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
        return Result.Success();
    }

    public Result Archive()
    {
        Status = JobStatus.Archived;
        DeletedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
        return Result.Success();
    }

    public bool IsAcceptingApplications() => Status == JobStatus.Published;

    public void IncrementViews() { ViewsCount++; }
    public void IncrementApplications() { ApplicationsCount++; }

    private static string Slugify(string value)
    {
        var normalized = value.Normalize(System.Text.NormalizationForm.FormD);
        var chars = normalized.Where(c =>
            System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c) != System.Globalization.UnicodeCategory.NonSpacingMark).ToArray();
        var slug = new string(chars).ToLowerInvariant();
        return System.Text.RegularExpressions.Regex.Replace(slug, "[^a-z0-9]+", "-").Trim('-');
    }
}

/// <summary>Evento de domínio disparado ao publicar uma vaga.</summary>
public sealed record JobPublished(Guid JobId, Guid CompanyId) : IDomainEvent
{
    public Guid EventId { get; } = Guid.NewGuid();
    public DateTime OccurredAt { get; } = DateTime.UtcNow;
}
