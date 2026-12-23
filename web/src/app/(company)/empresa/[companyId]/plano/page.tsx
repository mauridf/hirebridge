"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { PlanUsageCard } from "@/components/company/billing/plan-usage-card";
import { PaymentMethodCard } from "@/components/company/billing/payment-method-card";
import { InvoiceHistoryTable } from "@/components/company/billing/invoice-history-table";
import {
  getSubscription,
  getUsageSummary,
  listInvoices,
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
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const [sub, u, inv] = await Promise.all([
          getSubscription(params.companyId).catch(() => null),
          getUsageSummary(params.companyId).catch(() => null),
          listInvoices(params.companyId).catch(() => []),
        ]);
        setSubscription(sub);
        setUsage(u);
        setInvoices(inv);
      } catch {
        toast.error("Não foi possível carregar o plano.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.companyId]);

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

          <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
            <header className="flex items-center justify-between border-b border-light-outline-variant px-5 py-4">
              <h2 className="font-headline text-headline-sm text-navy-900">
                Histórico de faturas
              </h2>
              <span className="font-mono text-mono-md text-light-on-surface-variant">
                CNPJ 12.345.678/0001-90
              </span>
            </header>
            <InvoiceHistoryTable
              invoices={invoices}
              onDownloadReceipt={(inv) => {
                if (inv.receiptUrl) window.open(inv.receiptUrl, "_blank", "noopener,noreferrer");
                else toast.info("Comprovante disponível em breve.");
              }}
            />
          </section>
        </div>
      ) : (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Não foi possível carregar os dados do plano.
        </p>
      )}
    </CompanyLayout>
  );
}
