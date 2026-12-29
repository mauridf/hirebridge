namespace HireBridge.Application.Billing.Abstractions;

public interface IPaymentGateway
{
    Task<CheckoutResult> CreateCheckoutAsync(CheckoutRequest request, CancellationToken ct = default);
    Task<bool> ValidateWebhookAsync(string payload, string? signatureHeader, CancellationToken ct = default);
}

public sealed record CheckoutRequest(Guid SubscriptionId, string PlanCode, string BillingCycle, string PaymentMethod, string CustomerEmail, string CustomerName, int AmountCents = 0);
public sealed record CheckoutResult(string CheckoutUrl, string ProviderSubscriptionId);
