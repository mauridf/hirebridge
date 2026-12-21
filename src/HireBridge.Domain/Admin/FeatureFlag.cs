using HireBridge.Domain.Common;

namespace HireBridge.Domain.Admin;

public sealed class FeatureFlag : Entity
{
    public string Key { get; private set; } = default!;
    public string? Description { get; private set; }
    public bool IsEnabled { get; private set; }
    public short RolloutPercent { get; private set; }
    public string AudienceJson { get; private set; } = "{}";
    public Guid? UpdatedBy { get; private set; }
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private FeatureFlag() { }

    public static FeatureFlag Create(string key, string? description, bool isEnabled, short rolloutPercent, string audienceJson)
        => new() { Key = key, Description = description, IsEnabled = isEnabled, RolloutPercent = rolloutPercent, AudienceJson = audienceJson };

    public void Update(bool isEnabled, short rolloutPercent, string audienceJson, Guid updatedBy)
    {
        IsEnabled = isEnabled;
        RolloutPercent = (short)Math.Clamp((int)rolloutPercent, 0, 100);
        AudienceJson = audienceJson;
        UpdatedBy = updatedBy;
        UpdatedAt = DateTime.UtcNow;
    }
}
