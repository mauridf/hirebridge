using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Content.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Content.Commands.UnpublishCompanyPage;

public sealed record UnpublishCompanyPageCommand(Guid UserId, Guid CompanyId) : IRequest<Result>;

public sealed class UnpublishCompanyPageHandler(ICompanyPageRepository pages, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<UnpublishCompanyPageCommand, Result>
{
    public async Task<Result> Handle(UnpublishCompanyPageCommand cmd, CancellationToken ct)
    {
        await memberships.EnsureRoleAsync(cmd.UserId, cmd.CompanyId, CompanyRole.Admin, ct);
        var page = await pages.GetByCompanyAsync(cmd.CompanyId, ct);
        if (page is null) return Result.Failure(Error.NotFound());
        page.Unpublish();
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
