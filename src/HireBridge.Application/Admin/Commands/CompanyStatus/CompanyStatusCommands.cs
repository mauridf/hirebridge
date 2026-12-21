using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Admin.Commands.CompanyStatus;

public sealed record SetCompanyStatusCommand(Guid UserId, Guid CompanyId, string Status) : IRequest<Result>;

public sealed class SetCompanyStatusHandler(ICompanyRepository companies, IUnitOfWork uow, HireBridge.Application.Admin.Abstractions.IAuditService audit)
    : IRequestHandler<SetCompanyStatusCommand, Result>
{
    public async Task<Result> Handle(SetCompanyStatusCommand cmd, CancellationToken ct)
    {
        var c = await companies.GetByIdAsync(cmd.CompanyId, ct);
        if (c is null) return Result.Failure(Error.NotFound());
        if (cmd.Status == "suspended") c.Suspend();
        else if (cmd.Status == "active") c.Activate();
        else return Result.Failure(Error.Validation("Status inválido.", "VALIDATION_ERROR"));
        await uow.SaveChangesAsync(ct);
        await audit.LogAsync(cmd.UserId, "superadmin", c.Id, "company.status_changed", "company", c.Id, null, cmd.Status, null, null, null, null, ct);
        return Result.Success();
    }
}
