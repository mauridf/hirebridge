using FluentValidation;
using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Ats;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.CreateOffer;

public sealed record CreateOfferCommand(
    Guid UserId, Guid ApplicationId, string Title, int SalaryCents, string Currency,
    string ContractType, string BenefitsJson, DateOnly? StartDate, DateTime ExpiresAt)
    : IRequest<Result<CreateOfferResponse>>;

public sealed record CreateOfferResponse(Guid Id, string Status, DateTime ExpiresAt);

public sealed class CreateOfferValidator : AbstractValidator<CreateOfferCommand>
{
    public CreateOfferValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.SalaryCents).GreaterThan(0);
        RuleFor(x => x.ExpiresAt).GreaterThan(DateTime.UtcNow).WithMessage("A expiração deve ser futura.");
    }
}

public sealed class CreateOfferHandler(
    IApplicationRepository applications,
    IOfferRepository offers,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<CreateOfferCommand, Result<CreateOfferResponse>>
{
    public async Task<Result<CreateOfferResponse>> Handle(CreateOfferCommand cmd, CancellationToken ct)
    {
        var app = await applications.GetByIdAsync(cmd.ApplicationId, ct);
        if (app is null) return Result.Failure<CreateOfferResponse>(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, app.CompanyId, CompanyRole.Admin, ct);

        var offer = Offer.Create(cmd.ApplicationId, app.CompanyId, cmd.Title, cmd.SalaryCents,
            string.IsNullOrWhiteSpace(cmd.Currency) ? "BRL" : cmd.Currency, cmd.ContractType,
            cmd.BenefitsJson, cmd.StartDate, cmd.ExpiresAt, cmd.UserId);

        await offers.AddAsync(offer, ct);
        await uow.SaveChangesAsync(ct);

        return Result.Success(new CreateOfferResponse(offer.Id, offer.Status.ToString().ToLowerInvariant(), offer.ExpiresAt));
    }
}
