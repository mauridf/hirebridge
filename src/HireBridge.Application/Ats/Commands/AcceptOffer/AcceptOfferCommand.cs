using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Notify.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ats.Commands.AcceptOffer;

public sealed record AcceptOfferCommand(Guid UserId, Guid OfferId, string? Ip, string? ResponseHash)
    : IRequest<Result<AcceptOfferResponse>>;

public sealed record AcceptOfferResponse(Guid Id, string Status, Guid ApplicationId, string ApplicationStatus);

public sealed class AcceptOfferHandler(
    IOfferRepository offers,
    IApplicationRepository applications,
    IAnalyticsEventService analytics,
    INotificationService notifications,
    IUnitOfWork uow)
    : IRequestHandler<AcceptOfferCommand, Result<AcceptOfferResponse>>
{
    public async Task<Result<AcceptOfferResponse>> Handle(AcceptOfferCommand cmd, CancellationToken ct)
    {
        var offer = await offers.GetByIdAsync(cmd.OfferId, ct);
        if (offer is null) return Result.Failure<AcceptOfferResponse>(Error.NotFound());

        var app = await applications.GetByIdForCandidateAsync(offer.ApplicationId, cmd.UserId, ct);
        if (app is null) return Result.Failure<AcceptOfferResponse>(Error.Forbidden("FORBIDDEN", "Proposta não pertence a você."));

        var r = offer.Accept(cmd.Ip, cmd.ResponseHash);
        if (r.IsFailure) return Result.Failure<AcceptOfferResponse>(r.Error);

        var hire = app.Hire(cmd.UserId);
        if (hire.IsFailure) return Result.Failure<AcceptOfferResponse>(hire.Error);

        await uow.SaveChangesAsync(ct);

        await notifications.NotifyAsync(new NotificationRequest(
            offer.CreatedBy, "offer.accepted", "Proposta aceita",
            $"A proposta para {offer.Title} foi aceita.",
            $"/empresa/propostas/{offer.Id}", null), ct);

        await analytics.TrackAsync(offer.CompanyId, cmd.UserId, "offer.accepted", "offer", offer.Id,
            new { offerId = offer.Id, applicationId = app.Id }, ct);

        return Result.Success(new AcceptOfferResponse(offer.Id, "accepted", app.Id, app.Status.ToString().ToLowerInvariant()));
    }
}
