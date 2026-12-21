using System.Text.Json;
using HireBridge.Application.Billing.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Billing;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Billing.Commands.ProcessAsaasWebhook;

public sealed record ProcessAsaasWebhookCommand(string EventId, string EventType, string PayloadJson) : IRequest<Result>;

public sealed class ProcessAsaasWebhookHandler(
    IPaymentEventRepository events,
    ISubscriptionRepository subscriptions,
    IInvoiceRepository invoices,
    IUnitOfWork uow)
    : IRequestHandler<ProcessAsaasWebhookCommand, Result>
{
    public async Task<Result> Handle(ProcessAsaasWebhookCommand cmd, CancellationToken ct)
    {
        // Idempotência: se já processou, retorna sucesso.
        var existing = await events.GetByProviderEventAsync("asaas", cmd.EventId, ct);
        if (existing is not null) return Result.Success();

        var ev = PaymentEvent.Create("asaas", cmd.EventId, cmd.EventType, cmd.PayloadJson);
        await events.AddAsync(ev, ct);

        try
        {
            using var doc = JsonDocument.Parse(cmd.PayloadJson);
            var payment = doc.RootElement.TryGetProperty("payment", out var p) ? p : doc.RootElement;
            var subscriptionId = payment.TryGetProperty("externalReference", out var er) && Guid.TryParse(er.GetString(), out var g) ? g : Guid.Empty;

            if (subscriptionId != Guid.Empty)
            {
                var sub = await subscriptions.GetByIdAsync(subscriptionId, ct);
                if (sub is not null && cmd.EventType == "PAYMENT_CONFIRMED")
                {
                    sub.Activate(DateTime.UtcNow, DateTime.UtcNow.AddMonths(1));
                    var inv = Invoice.Create(sub.Id, (int)(payment.TryGetProperty("value", out var v) ? v.GetDecimal() * 100 : 0), DateOnly.FromDateTime(DateTime.UtcNow));
                    inv.MarkPaid(DateTime.UtcNow);
                    await invoices.AddAsync(inv, ct);
                }
                else if (sub is not null && cmd.EventType == "PAYMENT_OVERDUE")
                {
                    sub.MarkPastDue();
                }
            }
            ev.MarkProcessed();
            await uow.SaveChangesAsync(ct);
            return Result.Success();
        }
        catch (Exception ex)
        {
            ev.MarkError(ex.Message);
            await uow.SaveChangesAsync(ct);
            return Result.Failure(Error.Validation("Falha ao processar webhook.", "WEBHOOK_PROCESSING_ERROR"));
        }
    }
}
