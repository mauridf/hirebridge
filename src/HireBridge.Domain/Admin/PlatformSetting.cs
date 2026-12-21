using HireBridge.Domain.Common;

namespace HireBridge.Domain.Admin;

public sealed class PlatformSetting : Entity
{
    public string Key { get; private set; } = default!;
    public string ValueJson { get; private set; } = "{}";
    public string? Description { get; private set; }
    public Guid? UpdatedBy { get; private set; }
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private PlatformSetting() { }

    public static PlatformSetting Create(string key, string valueJson, string? description)
        => new() { Key = key, ValueJson = valueJson, Description = description };

    public void Update(string valueJson, string? description, Guid updatedBy)
    {
        ValueJson = valueJson;
        Description = description;
        UpdatedBy = updatedBy;
        UpdatedAt = DateTime.UtcNow;
    }
}
