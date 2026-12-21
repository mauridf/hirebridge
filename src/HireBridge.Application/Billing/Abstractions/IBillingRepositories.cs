using HireBridge.Domain.Billing;

namespace HireBridge.Application.Billing.Abstractions;

public interface IPlanRepository
{
    Task<IReadOnlyList<Plan>> ListActiveAsync(string? audience, CancellationToken ct = default);
    Task<Plan?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<Plan?> GetByCodeAsync(string code, CancellationToken ct = default);
    Task AddAsync(Plan plan, CancellationToken ct = default);
}

public interface ISubscriptionRepository
{
    Task<Subscription?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<Subscription?> GetActiveByCompanyAsync(Guid companyId, CancellationToken ct = default);
    Task<Subscription?> GetActiveByUserAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(Subscription subscription, CancellationToken ct = default);
}

public interface IInvoiceRepository
{
    Task<Invoice?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<Invoice>> ListBySubscriptionAsync(Guid subscriptionId, CancellationToken ct = default);
    Task AddAsync(Invoice invoice, CancellationToken ct = default);
}

public interface IPaymentEventRepository
{
    Task<PaymentEvent?> GetByProviderEventAsync(string provider, string eventId, CancellationToken ct = default);
    Task AddAsync(PaymentEvent ev, CancellationToken ct = default);
}

public interface ICreditLedgerRepository
{
    Task<int> GetBalanceAsync(Guid companyId, CancellationToken ct = default);
    Task AddAsync(CreditLedger entry, CancellationToken ct = default);
}
