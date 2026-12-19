using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.CancelOffer;

public sealed record CancelOfferCommand(Guid UserId, Guid OfferId) : IRequest<Result>;

public sealed class CancelOfferHandler(IOfferRepository offers, IMembershipService memberships, IUnitOfWork uow)
    : IRequestHandler<CancelOfferCommand, Result>
{
    public async Task<Result> Handle(CancelOfferCommand cmd, CancellationToken ct)
    {
        var offer = await offers.GetByIdAsync(cmd.OfferId, ct);
        if (offer is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, offer.CompanyId, CompanyRole.Admin, ct);
        var r = offer.Cancel();
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
