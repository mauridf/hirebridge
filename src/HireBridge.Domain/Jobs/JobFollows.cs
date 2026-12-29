using HireBridge.Domain.Common;

namespace HireBridge.Domain.Jobs;

public sealed class SavedJob : Entity
{
    public Guid UserId { get; private set; }
    public Guid JobId { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private SavedJob() { }

    public static SavedJob Create(Guid userId, Guid jobId) => new() { UserId = userId, JobId = jobId };
}

public sealed class JobAlert : Entity
{
    public Guid UserId { get; private set; }
    public string Name { get; private set; } = default!;
    public string Filters { get; private set; } = "{}";
    public string Frequency { get; private set; } = "daily";
    public bool IsActive { get; private set; } = true;
    public DateTime? LastSentAt { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private JobAlert() { }

    public static JobAlert Create(Guid userId, string name, string filters, string frequency)
    {
        return new JobAlert
        {
            UserId = userId,
            Name = name.Trim(),
            Filters = filters,
            Frequency = frequency,
            IsActive = true
        };
    }

    public void Update(string? name, string? filters, string? frequency, bool? isActive)
    {
        if (!string.IsNullOrWhiteSpace(name)) Name = name.Trim();
        if (!string.IsNullOrWhiteSpace(filters)) Filters = filters;
        if (!string.IsNullOrWhiteSpace(frequency)) Frequency = frequency;
        if (isActive.HasValue) IsActive = isActive.Value;
    }

    public void SetActive(bool isActive)
    {
        IsActive = isActive;
    }
}
