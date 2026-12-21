using HireBridge.Application.Admin.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Admin;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Admin.Commands.Moderation;

public sealed record ListModerationQuery(string? Status) : IRequest<Result<IReadOnlyList<ModerationCaseDto>>>;
public sealed record ModerationCaseDto(Guid Id, string EntityType, Guid EntityId, Guid? CompanyId, string Reason, string? Details, string Status, DateTime CreatedAt);

public sealed class ListModerationHandler(IModerationCaseRepository repo)
    : IRequestHandler<ListModerationQuery, Result<IReadOnlyList<ModerationCaseDto>>>
{
    public async Task<Result<IReadOnlyList<ModerationCaseDto>>> Handle(ListModerationQuery query, CancellationToken ct)
        => Result.Success<IReadOnlyList<ModerationCaseDto>>((await repo.ListAsync(query.Status, ct)).Select(m => new ModerationCaseDto(m.Id, m.EntityType.ToString().ToLowerInvariant(), m.EntityId, m.CompanyId, m.Reason, m.Details, m.Status.ToString().ToLowerInvariant(), m.CreatedAt)).ToList());
}

public sealed record ResolveModerationCommand(Guid UserId, Guid CaseId, string Resolution, bool Dismiss) : IRequest<Result>;

public sealed class ResolveModerationHandler(IModerationCaseRepository repo, IUnitOfWork uow, IAuditService audit)
    : IRequestHandler<ResolveModerationCommand, Result>
{
    public async Task<Result> Handle(ResolveModerationCommand cmd, CancellationToken ct)
    {
        var c = await repo.GetByIdAsync(cmd.CaseId, ct);
        if (c is null) return Result.Failure(Error.NotFound());
        if (cmd.Dismiss) c.Dismiss(cmd.UserId, cmd.Resolution);
        else c.Resolve(cmd.UserId, cmd.Resolution);
        await uow.SaveChangesAsync(ct);
        await audit.LogAsync(cmd.UserId, "superadmin", c.CompanyId, "moderation.resolved", "moderation_case", c.Id, null, cmd.Resolution, null, null, null, null, ct);
        return Result.Success();
    }
}
