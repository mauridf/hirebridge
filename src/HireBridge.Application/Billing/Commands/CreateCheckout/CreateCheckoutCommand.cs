using HireBridge.Application.Billing.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Billing;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Billing.Commands.CreateCheckout;

public sealed record CreateCheckoutCommand(Guid UserId, Guid CompanyId, string PlanCode, string BillingCycle, string PaymentMethod)
    : IRequest<Result<CreateCheckoutResponse>>;

public sealed record CreateCheckoutResponse(Guid SubscriptionId, string Status, string CheckoutUrl, DateTime? TrialEndsAt);

public sealed class CreateCheckoutHandler(
    IPlanRepository plans,
    ISubscriptionRepository subscriptions,
    IPaymentGateway gateway,
    IUserRepository users,
    IUnitOfWork uow)
    : IRequestHandler<CreateCheckoutCommand, Result<CreateCheckoutResponse>>
{
    public async Task<Result<CreateCheckoutResponse>> Handle(CreateCheckoutCommand cmd, CancellationToken ct)
    {
        var plan = await plans.GetByCodeAsync(cmd.PlanCode, ct);
        if (plan is null) return Result.Failure<CreateCheckoutResponse>(Error.NotFound());

        var existing = await subscriptions.GetActiveByCompanyAsync(cmd.CompanyId, ct);
        if (existing is not null && existing.CompanyId == cmd.CompanyId)
            return Result.Failure<CreateCheckoutResponse>(Error.Conflict("SUBSCRIPTION_EXISTS", "Já existe assinatura ativa para esta empresa."));

        var sub = Subscription.CreateForCompany(cmd.CompanyId, plan.Id, DateTime.UtcNow.AddDays(14));
        await subscriptions.AddAsync(sub, ct);
        await uow.SaveChangesAsync(ct);

        var isAnnual = string.Equals(cmd.BillingCycle, "annual", StringComparison.OrdinalIgnoreCase);
        var amountCents = isAnnual ? plan.PriceYearCents : plan.PriceMonthCents;

        var user = await users.GetByIdAsync(cmd.UserId, ct);
        var checkout = await gateway.CreateCheckoutAsync(new CheckoutRequest(
            sub.Id, plan.Code, cmd.BillingCycle, cmd.PaymentMethod,
            user?.Email ?? "", user?.FullName ?? "", amountCents), ct);
        return Result.Success(new CreateCheckoutResponse(sub.Id, sub.Status.ToString().ToLowerInvariant(), checkout.CheckoutUrl, sub.TrialEndsAt));
    }
}
