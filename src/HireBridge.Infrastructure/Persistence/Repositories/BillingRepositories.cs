using HireBridge.Application.Billing.Abstractions;
using HireBridge.Domain.Billing;
using HireBridge.Domain.Billing.Enums;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class PlanRepository(HireBridgeDbContext db) : IPlanRepository
{
    public async Task<IReadOnlyList<Plan>> ListActiveAsync(string? audience, CancellationToken ct = default)
    {
        var q = db.Plans.Where(p => p.IsActive);
        if (!string.IsNullOrWhiteSpace(audience) && Enum.TryParse<PlanAudience>(audience, true, out var a))
            q = q.Where(p => p.Audience == a);
        return await q.OrderBy(p => p.SortOrder).ToListAsync(ct);
    }
    public Task<Plan?> GetByIdAsync(Guid id, CancellationToken ct = default) => db.Plans.FirstOrDefaultAsync(p => p.Id == id, ct);
    public Task<Plan?> GetByCodeAsync(string code, CancellationToken ct = default) => db.Plans.FirstOrDefaultAsync(p => p.Code == code.ToLowerInvariant(), ct);
    public async Task AddAsync(Plan plan, CancellationToken ct = default) => await db.Plans.AddAsync(plan, ct);
}

public sealed class SubscriptionRepository(HireBridgeDbContext db) : ISubscriptionRepository
{
    public Task<Subscription?> GetByIdAsync(Guid id, CancellationToken ct = default) => db.Subscriptions.FirstOrDefaultAsync(s => s.Id == id, ct);
    public Task<Subscription?> GetActiveByCompanyAsync(Guid companyId, CancellationToken ct = default)
        => db.Subscriptions.FirstOrDefaultAsync(s => s.CompanyId == companyId && s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trialing || s.Status == SubscriptionStatus.PastDue, ct);
    public Task<Subscription?> GetActiveByUserAsync(Guid userId, CancellationToken ct = default)
        => db.Subscriptions.FirstOrDefaultAsync(s => s.UserId == userId && s.Status == SubscriptionStatus.Active || s.Status == SubscriptionStatus.Trialing || s.Status == SubscriptionStatus.PastDue, ct);
    public async Task AddAsync(Subscription subscription, CancellationToken ct = default) => await db.Subscriptions.AddAsync(subscription, ct);
}

public sealed class InvoiceRepository(HireBridgeDbContext db) : IInvoiceRepository
{
    public Task<Invoice?> GetByIdAsync(Guid id, CancellationToken ct = default) => db.Invoices.FirstOrDefaultAsync(i => i.Id == id, ct);
    public async Task<IReadOnlyList<Invoice>> ListBySubscriptionAsync(Guid subscriptionId, CancellationToken ct = default)
        => await db.Invoices.Where(i => i.SubscriptionId == subscriptionId).OrderByDescending(i => i.DueDate).ToListAsync(ct);
    public async Task AddAsync(Invoice invoice, CancellationToken ct = default) => await db.Invoices.AddAsync(invoice, ct);
}

public sealed class PaymentEventRepository(HireBridgeDbContext db) : IPaymentEventRepository
{
    public Task<PaymentEvent?> GetByProviderEventAsync(string provider, string eventId, CancellationToken ct = default)
        => db.PaymentEvents.FirstOrDefaultAsync(e => e.Provider == provider && e.EventId == eventId, ct);
    public async Task AddAsync(PaymentEvent ev, CancellationToken ct = default) => await db.PaymentEvents.AddAsync(ev, ct);
}

public sealed class CreditLedgerRepository(HireBridgeDbContext db) : ICreditLedgerRepository
{
    public async Task<int> GetBalanceAsync(Guid companyId, CancellationToken ct = default)
    {
        var last = await db.CreditLedgers.Where(c => c.CompanyId == companyId).OrderByDescending(c => c.CreatedAt).FirstOrDefaultAsync(ct);
        return last?.BalanceAfter ?? 0;
    }
    public async Task AddAsync(CreditLedger entry, CancellationToken ct = default) => await db.CreditLedgers.AddAsync(entry, ct);
}
