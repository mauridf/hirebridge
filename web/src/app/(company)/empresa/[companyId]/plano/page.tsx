"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { PlanUsageCard } from "@/components/company/billing/plan-usage-card";
import { PaymentMethodCard } from "@/components/company/billing/payment-method-card";
import { InvoiceHistoryTable } from "@/components/company/billing/invoice-history-table";
import { Button } from "@/components/ui/button";
import {
  getCompany,
  getSubscription,
  getUsageSummary,
  listInvoices,
  listMyCompanies,
  cancelSubscription,
  reactivateSubscription,
  subscriptionStatusLabel,
  roleLabel,
  type CompanyDetail,
  type SubscriptionDetail,
  type UsageSummary,
  type InvoiceItem,
} from "@/lib/company-api";

export default function PlanoPage() {
  const params = useParams<{ companyId: string }>();
  const router = useRouter();
  const [subscription, setSubscription] = React.useState<SubscriptionDetail | null>(null);
  const [usage, setUsage] = React.useState<UsageSummary | null>(null);
  const [invoices, setInvoices] = React.useState<InvoiceItem[]>([]);
  const [company, setCompany] = React.useState<CompanyDetail | null>(null);
  const [myRole, setMyRole] = React.useState<string>("");
  const [loading, setLoading] = React.useState(true);
  const [acting, setActing] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const [sub, u, inv, c, mine] = await Promise.all([
        getSubscription(params.companyId).catch(() => null),
        getUsageSummary(params.companyId).catch(() => null),
        listInvoices(params.companyId).catch(() => []),
        getCompany(params.companyId).catch(() => null),
        listMyCompanies().catch(() => []),
      ]);
      setSubscription(sub);
      setUsage(u);
      setInvoices(inv);
      setCompany(c);
      const entry = mine.find((m) => m.id === params.companyId);
      setMyRole(entry ? roleLabel(entry.role) : "");
    } catch {
      toast.error("Não foi possível carregar o plano.");
    } finally {
      setLoading(false);
    }
  }, [params.companyId]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [sub, u, inv, c, mine] = await Promise.all([
          getSubscription(params.companyId).catch(() => null),
          getUsageSummary(params.companyId).catch(() => null),
          listInvoices(params.companyId).catch(() => []),
          getCompany(params.companyId).catch(() => null),
          listMyCompanies().catch(() => []),
        ]);
        if (!active) return;
        setSubscription(sub);
        setUsage(u);
        setInvoices(inv);
        setCompany(c);
        const entry = mine.find((m) => m.id === params.companyId);
        setMyRole(entry ? roleLabel(entry.role) : "");
      } catch {
        if (active) toast.error("Não foi possível carregar o plano.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.companyId]);

  async function handleCancel() {
    if (
      !window.confirm(
        "Cancelar a assinatura? A empresa permanecerá com acesso até o fim do período já pago e depois ficará com o plano restrito."
      )
    ) {
      return;
    }
    setActing(true);
    try {
      await cancelSubscription(params.companyId);
      toast.success("Assinatura cancelada.");
      await load();
    } catch {
      toast.error("Não foi possível cancelar a assinatura.");
    } finally {
      setActing(false);
    }
  }

  async function handleReactivate() {
    setActing(true);
    try {
      await reactivateSubscription(params.companyId);
      toast.success("Assinatura reativada.");
      await load();
    } catch {
      toast.error("Não foi possível reativar a assinatura.");
    } finally {
      setActing(false);
    }
  }

  const canManage = myRole === "Owner" || myRole === "Admin";
  const isCanceled = subscription?.status === "canceled" || subscription?.status === "suspended";

  return (
    <CompanyLayout title="Plano e assinatura">
      {loading ? (
        <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
      ) : subscription && usage ? (
        <div className="flex flex-col gap-gutter-lg">
          <section className="grid grid-cols-1 items-stretch gap-gutter-lg lg:grid-cols-12">
            <PlanUsageCard
              subscription={subscription}
              usage={usage}
              onUpgrade={() => router.push(`/empresa/${params.companyId}/plano/trocar`)}
            />
            <PaymentMethodCard subscription={subscription} />
          </section>

          {canManage && (
            <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div>
                <h2 className="font-headline text-headline-sm text-navy-900">Gerenciar assinatura</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Status atual: <strong className="text-light-on-surface">{subscriptionStatusLabel(subscription.status)}</strong>
                  {isCanceled
                    ? ". Reative a assinatura para voltar a contratar novos planos e manter os recursos ativos."
                    : ". Ao cancelar, o acesso continua até o fim do período atual e não há novas cobranças."}
                </p>
              </div>
              {isCanceled ? (
                <Button type="button" onClick={handleReactivate} disabled={acting}>
                  {acting ? "Reativando..." : "Reativar assinatura"}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={acting}
                  className="border-danger text-danger hover:bg-danger-bg"
                >
                  {acting ? "Cancelando..." : "Cancelar assinatura"}
                </Button>
              )}
            </section>
          )}

          <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant px-5 py-4">
              <h2 className="font-headline text-headline-sm text-navy-900">
                Histórico de faturas
              </h2>
              <span className="font-mono text-mono-md text-light-on-surface-variant">
                CNPJ {company?.cnpj?.trim() || "—"}
              </span>
            </header>
            <InvoiceHistoryTable
              invoices={invoices}
              onDownloadReceipt={(inv) => {
                if (inv.receiptUrl) window.open(inv.receiptUrl, "_blank", "noopener,noreferrer");
                else toast.info("Comprovante indisponível para esta fatura.");
              }}
            />
          </section>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-2">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Não foi possível carregar os dados do plano.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
            Tentar novamente
          </Button>
        </div>
      )}
    </CompanyLayout>
  );
}
