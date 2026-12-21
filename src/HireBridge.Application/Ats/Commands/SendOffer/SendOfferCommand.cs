using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Notify.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.SendOffer;

public sealed record SendOfferCommand(Guid UserId, Guid OfferId) : IRequest<Result<SendOfferResponse>>;
public sealed record SendOfferResponse(Guid Id, string Status, DateTime? SentAt, DateTime ExpiresAt);

public sealed class SendOfferHandler(IApplicationRepository applications, IOfferRepository offers, IMembershipService memberships, IAnalyticsEventService analytics, INotificationService notifications, IUnitOfWork uow)
    : IRequestHandler<SendOfferCommand, Result<SendOfferResponse>>
{
    public async Task<Result<SendOfferResponse>> Handle(SendOfferCommand cmd, CancellationToken ct)
    {
        var offer = await offers.GetByIdAsync(cmd.OfferId, ct);
        if (offer is null) return Result.Failure<SendOfferResponse>(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, offer.CompanyId, CompanyRole.Admin, ct);

        var app = await applications.GetByIdAsync(offer.ApplicationId, ct);
        if (app is null) return Result.Failure<SendOfferResponse>(Error.NotFound());

        var r = offer.Send(DateTime.UtcNow);
        if (r.IsFailure) return Result.Failure<SendOfferResponse>(r.Error);

        await uow.SaveChangesAsync(ct);

        await notifications.NotifyAsync(new NotificationRequest(
            app.CandidateId, "offer.sent", "Você recebeu uma proposta",
            $"Proposta para {offer.Title}. Expira em {offer.ExpiresAt:dd/MM/yyyy}.",
            $"/app/propostas/{offer.Id}", null), ct);

        await analytics.TrackAsync(offer.CompanyId, cmd.UserId, "offer.sent", "offer", offer.Id,
            new { offerId = offer.Id, salaryCents = offer.SalaryCents }, ct);

        return Result.Success(new SendOfferResponse(offer.Id, "sent", offer.SentAt, offer.ExpiresAt));
    }
}
