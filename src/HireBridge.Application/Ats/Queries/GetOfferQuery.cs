using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record GetOfferQuery(Guid UserId, Guid OfferId, bool IsCandidate = false) : IRequest<Result<OfferDetail>>;

public sealed record OfferDetail(
    Guid Id, Guid ApplicationId, string Title, int SalaryCents, string Currency, string ContractType,
    string BenefitsJson, DateOnly? StartDate, DateTime ExpiresAt, string Status,
    DateTime? SentAt, DateTime? RespondedAt);

public sealed class GetOfferHandler(IOfferRepository offers, IMembershipService memberships)
    : IRequestHandler<GetOfferQuery, Result<OfferDetail>>
{
    public async Task<Result<OfferDetail>> Handle(GetOfferQuery query, CancellationToken ct)
    {
        var o = await offers.GetByIdAsync(query.OfferId, ct);
        if (o is null) return Result.Failure<OfferDetail>(Error.NotFound());
        if (!query.IsCandidate)
            await memberships.EnsureRoleAsync(query.UserId, o.CompanyId, CompanyRole.Viewer, ct);

        return Result.Success(new OfferDetail(o.Id, o.ApplicationId, o.Title, o.SalaryCents, o.Currency,
            o.ContractType, o.BenefitsJson, o.StartDate, o.ExpiresAt, o.Status.ToString().ToLowerInvariant(),
            o.SentAt, o.RespondedAt));
    }
}
