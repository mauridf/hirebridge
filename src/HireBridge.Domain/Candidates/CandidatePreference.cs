using HireBridge.Domain.Common;

namespace HireBridge.Domain.Candidates;

public sealed class CandidatePreference : Entity
{
    public Guid UserId { get; private set; }
    public string[] DesiredTitles { get; private set; } = [];
    public string[] DesiredLocations { get; private set; } = [];
    public string[] DesiredWorkModels { get; private set; } = [];
    public string[] DesiredContracts { get; private set; } = [];
    public string[] DesiredIndustries { get; private set; } = [];
    public int? MinSalaryCents { get; private set; }
    public string? Availability { get; private set; }
    public bool Relocate { get; private set; }
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private CandidatePreference() { }

    public static CandidatePreference Create(Guid userId)
        => new() { UserId = userId };

    public void Update(
        string[] desiredTitles, string[] desiredLocations, string[] desiredWorkModels,
        string[] desiredContracts, string[] desiredIndustries,
        int? minSalaryCents, string? availability, bool relocate)
    {
        DesiredTitles = desiredTitles ?? [];
        DesiredLocations = desiredLocations ?? [];
        DesiredWorkModels = desiredWorkModels ?? [];
        DesiredContracts = desiredContracts ?? [];
        DesiredIndustries = desiredIndustries ?? [];
        MinSalaryCents = minSalaryCents;
        Availability = availability;
        Relocate = relocate;
        UpdatedAt = DateTime.UtcNow;
    }
}
