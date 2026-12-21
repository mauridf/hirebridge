using HireBridge.Application.Admin.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Admin;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Admin.Commands.FeatureFlags;

public sealed record ListFeatureFlagsQuery() : IRequest<Result<IReadOnlyList<FeatureFlagDto>>>;
public sealed record FeatureFlagDto(string Key, string? Description, bool IsEnabled, short RolloutPercent, string AudienceJson);

public sealed class ListFeatureFlagsHandler(IFeatureFlagRepository flags)
    : IRequestHandler<ListFeatureFlagsQuery, Result<IReadOnlyList<FeatureFlagDto>>>
{
    public async Task<Result<IReadOnlyList<FeatureFlagDto>>> Handle(ListFeatureFlagsQuery query, CancellationToken ct)
        => Result.Success<IReadOnlyList<FeatureFlagDto>>((await flags.ListAsync(ct)).Select(f => new FeatureFlagDto(f.Key, f.Description, f.IsEnabled, f.RolloutPercent, f.AudienceJson)).ToList());
}

public sealed record UpdateFeatureFlagCommand(Guid UserId, string Key, bool IsEnabled, short RolloutPercent, string AudienceJson) : IRequest<Result>;

public sealed class UpdateFeatureFlagHandler(IFeatureFlagRepository flags, IUnitOfWork uow, IAuditService audit)
    : IRequestHandler<UpdateFeatureFlagCommand, Result>
{
    public async Task<Result> Handle(UpdateFeatureFlagCommand cmd, CancellationToken ct)
    {
        var flag = await flags.GetByKeyAsync(cmd.Key, ct);
        if (flag is null) return Result.Failure(Error.NotFound());
        flag.Update(cmd.IsEnabled, cmd.RolloutPercent, cmd.AudienceJson, cmd.UserId);
        await uow.SaveChangesAsync(ct);
        await audit.LogAsync(cmd.UserId, "superadmin", null, "feature_flag.updated", "feature_flag", flag.Id, null, flag.AudienceJson, null, null, null, null, ct);
        return Result.Success();
    }
}
