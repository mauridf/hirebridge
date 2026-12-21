using HireBridge.Application.Admin.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Admin.Queries;

public sealed record GetAuditLogsQuery(Guid? CompanyId, Guid? ActorUserId, string? EntityType, Guid? EntityId, int Page, int PageSize)
    : IRequest<Result<IReadOnlyList<AuditLogDto>>>;

public sealed record AuditLogDto(Guid Id, Guid? ActorUserId, string? ActorRole, Guid? CompanyId, string Action, string EntityType, Guid? EntityId, string? BeforeJson, string? AfterJson, string? Ip, string? RequestId, string? Reason, DateTime CreatedAt);

public sealed class GetAuditLogsHandler(IAuditLogRepository repo)
    : IRequestHandler<GetAuditLogsQuery, Result<IReadOnlyList<AuditLogDto>>>
{
    public async Task<Result<IReadOnlyList<AuditLogDto>>> Handle(GetAuditLogsQuery query, CancellationToken ct)
        => Result.Success<IReadOnlyList<AuditLogDto>>((await repo.ListAsync(query.CompanyId, query.ActorUserId, query.EntityType, query.EntityId, query.Page, query.PageSize, ct)).Select(a => new AuditLogDto(a.Id, a.ActorUserId, a.ActorRole, a.CompanyId, a.Action, a.EntityType, a.EntityId, a.BeforeJson, a.AfterJson, a.Ip, a.RequestId, a.Reason, a.CreatedAt)).ToList());
}
