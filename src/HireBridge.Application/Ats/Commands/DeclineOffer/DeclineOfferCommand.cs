using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ats.Commands.DeclineOffer;

public sealed record DeclineOfferCommand(Guid UserId, Guid OfferId, string? Ip, string? ResponseHash) : IRequest<Result>;

public sealed class DeclineOfferHandler(IOfferRepository offers, IApplicationRepository applications, IUnitOfWork uow)
    : IRequestHandler<DeclineOfferCommand, Result>
{
    public async Task<Result> Handle(DeclineOfferCommand cmd, CancellationToken ct)
    {
        var offer = await offers.GetByIdAsync(cmd.OfferId, ct);
        if (offer is null) return Result.Failure(Error.NotFound());
        var app = await applications.GetByIdForCandidateAsync(offer.ApplicationId, cmd.UserId, ct);
        if (app is null) return Result.Failure(Error.Forbidden("FORBIDDEN", "Proposta não pertence a você."));

        var r = offer.Decline(cmd.Ip, cmd.ResponseHash);
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
