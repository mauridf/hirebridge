using HireBridge.Application.Admin.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Admin;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Admin.Commands.Lgpd;

public sealed record ListLgpdRequestsQuery(string? Status) : IRequest<Result<IReadOnlyList<LgpdRequestDto>>>;
public sealed record LgpdRequestDto(Guid Id, Guid UserId, string Type, string Status, DateTime RequestedAt, DateTime DueAt, DateTime? CompletedAt);

public sealed class ListLgpdRequestsHandler(ILgpdRequestRepository repo)
    : IRequestHandler<ListLgpdRequestsQuery, Result<IReadOnlyList<LgpdRequestDto>>>
{
    public async Task<Result<IReadOnlyList<LgpdRequestDto>>> Handle(ListLgpdRequestsQuery query, CancellationToken ct)
        => Result.Success<IReadOnlyList<LgpdRequestDto>>((await repo.ListAsync(query.Status, ct)).Select(r => new LgpdRequestDto(r.Id, r.UserId, r.Type.ToString().ToLowerInvariant(), r.Status.ToString().ToLowerInvariant(), r.RequestedAt, r.DueAt, r.CompletedAt)).ToList());
}

public sealed record ProcessLgpdRequestCommand(Guid UserId, Guid RequestId, string Action, string? Notes) : IRequest<Result>;

public sealed class ProcessLgpdRequestHandler(ILgpdRequestRepository repo, IUnitOfWork uow, IAuditService audit)
    : IRequestHandler<ProcessLgpdRequestCommand, Result>
{
    public async Task<Result> Handle(ProcessLgpdRequestCommand cmd, CancellationToken ct)
    {
        var r = await repo.GetByIdAsync(cmd.RequestId, ct);
        if (r is null) return Result.Failure(Error.NotFound());

        if (cmd.Action == "start") r.StartProcessing(cmd.UserId);
        else if (cmd.Action == "complete") r.Complete();
        else if (cmd.Action == "reject") r.Reject(cmd.UserId, cmd.Notes ?? "");
        else return Result.Failure(Error.Validation("Ação inválida.", "VALIDATION_ERROR"));

        await uow.SaveChangesAsync(ct);
        await audit.LogAsync(cmd.UserId, "superadmin", null, $"lgpd.{cmd.Action}", "lgpd_request", r.Id, null, cmd.Notes, null, null, null, null, ct);
        return Result.Success();
    }
}
