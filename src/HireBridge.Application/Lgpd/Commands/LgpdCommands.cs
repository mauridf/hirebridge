using HireBridge.Application.Admin.Abstractions;
using HireBridge.Application.Admin.Commands.Lgpd;
using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Admin;
using HireBridge.Domain.Admin.Enums;
using HireBridge.Domain.Common;
using HireBridge.Domain.Identity;
using HireBridge.Domain.Identity.Enums;
using MediatR;

namespace HireBridge.Application.Lgpd.Commands;

public sealed record RequestDataExportCommand(Guid UserId) : IRequest<Result<LgpdRequestResponse>>;
public sealed record RequestAccountDeletionCommand(Guid UserId) : IRequest<Result<LgpdRequestResponse>>;
public sealed record LgpdRequestResponse(Guid Id, string Type, string Status, DateTime DueAt);

public sealed class RequestDataExportHandler(ILgpdRequestRepository lgpd, IUnitOfWork uow, IAuditService audit)
    : IRequestHandler<RequestDataExportCommand, Result<LgpdRequestResponse>>
{
    public async Task<Result<LgpdRequestResponse>> Handle(RequestDataExportCommand cmd, CancellationToken ct)
    {
        var existing = (await lgpd.ListAsync("Pending", ct)).FirstOrDefault(r => r.UserId == cmd.UserId && r.Type == LgpdRequestType.Export);
        if (existing is not null)
            return Result.Failure<LgpdRequestResponse>(Error.Conflict("LGPD_REQUEST_PENDING", "Já existe uma solicitação de exportação em andamento."));

        var req = LgpdRequest.Create(cmd.UserId, LgpdRequestType.Export);
        await lgpd.AddAsync(req, ct);
        await uow.SaveChangesAsync(ct);
        await audit.LogAsync(cmd.UserId, "candidate", null, "lgpd.export_requested", "lgpd_request", req.Id, null, null, null, null, null, null, ct);
        return Result.Success(new LgpdRequestResponse(req.Id, "export", "pending", req.DueAt));
    }
}

public sealed class RequestAccountDeletionHandler(ILgpdRequestRepository lgpd, IUnitOfWork uow, IAuditService audit)
    : IRequestHandler<RequestAccountDeletionCommand, Result<LgpdRequestResponse>>
{
    public async Task<Result<LgpdRequestResponse>> Handle(RequestAccountDeletionCommand cmd, CancellationToken ct)
    {
        var existing = (await lgpd.ListAsync("Pending", ct)).FirstOrDefault(r => r.UserId == cmd.UserId && r.Type == LgpdRequestType.Delete);
        if (existing is not null)
            return Result.Failure<LgpdRequestResponse>(Error.Conflict("LGPD_REQUEST_PENDING", "Já existe uma solicitação de exclusão em andamento."));

        var req = LgpdRequest.Create(cmd.UserId, LgpdRequestType.Delete);
        await lgpd.AddAsync(req, ct);
        await uow.SaveChangesAsync(ct);
        await audit.LogAsync(cmd.UserId, "candidate", null, "lgpd.delete_requested", "lgpd_request", req.Id, null, null, null, null, null, null, ct);
        return Result.Success(new LgpdRequestResponse(req.Id, "delete", "pending", req.DueAt));
    }
}

public sealed record GetConsentsQuery(Guid UserId) : IRequest<Result<IReadOnlyList<ConsentDto>>>;
public sealed record ConsentDto(string Type, string Version, bool Granted, DateTime CreatedAt);

public sealed class GetConsentsHandler(IConsentRepository consents)
    : IRequestHandler<GetConsentsQuery, Result<IReadOnlyList<ConsentDto>>>
{
    public async Task<Result<IReadOnlyList<ConsentDto>>> Handle(GetConsentsQuery query, CancellationToken ct)
        => Result.Success<IReadOnlyList<ConsentDto>>((await consents.GetByUserIdAsync(query.UserId, ct))
            .Select(c => new ConsentDto(c.Type.ToString().ToLowerInvariant(), c.Version, c.Granted, c.CreatedAt)).ToList());
}

public sealed record GrantConsentCommand(Guid UserId, string Type, bool Granted, string Version) : IRequest<Result>;

public sealed class GrantConsentHandler(IConsentRepository consents, IUnitOfWork uow)
    : IRequestHandler<GrantConsentCommand, Result>
{
    public async Task<Result> Handle(GrantConsentCommand cmd, CancellationToken ct)
    {
        if (!Enum.TryParse<ConsentType>(cmd.Type, true, out var type))
            return Result.Failure(Error.Validation("Tipo de consentimento inválido.", "VALIDATION_ERROR"));
        var consent = Consent.Create(cmd.UserId, type, cmd.Version, cmd.Granted, null, null);
        await consents.AddAsync(consent, ct);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

public sealed class ProcessLgpdRequestHandler(
    ILgpdRequestRepository repo,
    HireBridge.Application.Lgpd.Abstractions.IDataExportService export,
    HireBridge.Application.Lgpd.Abstractions.IDataDeletionService deletion,
    IUnitOfWork uow,
    IAuditService audit)
    : IRequestHandler<ProcessLgpdRequestCommand, Result>
{
    public async Task<Result> Handle(ProcessLgpdRequestCommand cmd, CancellationToken ct)
    {
        var r = await repo.GetByIdAsync(cmd.RequestId, ct);
        if (r is null) return Result.Failure(Error.NotFound());

        if (cmd.Action == "start")
        {
            r.StartProcessing(cmd.UserId);
        }
        else if (cmd.Action == "complete")
        {
            if (r.Type == LgpdRequestType.Export)
            {
                var result = await export.ExportAsync(r.UserId, ct);
                // O arquivo seria salvo no storage (R2/MinIO); aqui marcamos como completo.
            }
            else if (r.Type == LgpdRequestType.Delete || r.Type == LgpdRequestType.Anonymize)
            {
                await deletion.DeleteAsync(r.UserId, ct);
            }
            r.Complete();
        }
        else if (cmd.Action == "reject")
        {
            r.Reject(cmd.UserId, cmd.Notes ?? "");
        }
        else
        {
            return Result.Failure(Error.Validation("Ação inválida.", "VALIDATION_ERROR"));
        }

        await uow.SaveChangesAsync(ct);
        await audit.LogAsync(cmd.UserId, "superadmin", null, $"lgpd.{cmd.Action}", "lgpd_request", r.Id, null, cmd.Notes, null, null, null, null, ct);
        return Result.Success();
    }
}
