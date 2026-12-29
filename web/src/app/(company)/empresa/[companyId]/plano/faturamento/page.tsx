"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { FiscalDataForm } from "@/components/company/billing/fiscal-data-form";
import { InvoiceHistoryTable } from "@/components/company/billing/invoice-history-table";
import {
  getSubscription,
  listInvoices,
  type SubscriptionDetail,
  type InvoiceItem,
} from "@/lib/company-api";

export default function FaturamentoPage() {
  const params = useParams<{ companyId: string }>();
  const [subscription, setSubscription] = React.useState<SubscriptionDetail | null>(null);
  const [invoices, setInvoices] = React.useState<InvoiceItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const [s, inv] = await Promise.all([
          getSubscription(params.companyId).catch(() => null),
          listInvoices(params.companyId).catch(() => []),
        ]);
        setSubscription(s);
        setInvoices(inv);
      } catch {
        toast.error("Não foi possível carregar o faturamento.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.companyId]);

  return (
    <CompanyLayout title="Faturamento e NF-e">
      {loading ? (
        <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
      ) : (
        <div className="flex flex-col gap-gutter-lg">
          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
            <section className="flex flex-col justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-5">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-title text-title-lg text-navy-900">
                    Método de pagamento
                  </h2>
                  <span className="inline-flex rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">
                    Asaas ativo
                  </span>
                </div>

                {subscription?.paymentMethod?.kind === "credit_card" && (
                  <div className="flex items-center justify-between gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-title-lg text-navy-900" aria-hidden="true">
                        credit_card
                      </span>
                      <div>
                        <p className="font-label text-label-lg tabular-nums text-navy-900">
                          {subscription.paymentMethod.brand ?? "Cartão"} ••••{" "}
                          {subscription.paymentMethod.last4 ?? "••••"}
                        </p>
                        <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                          {subscription.paymentMethod.expiresAt
                            ? `Validade ${subscription.paymentMethod.expiresAt}`
                            : "Cartão principal"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-1">
                  <span className="font-label text-label-md text-light-on-surface">
                    Alternativas aceitas
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <span className="inline-flex rounded bg-light-surface-container px-2.5 py-1 font-label text-label-sm text-light-on-surface-variant">
                      PIX Automático
                    </span>
                    <span className="inline-flex rounded bg-light-surface-container px-2.5 py-1 font-label text-label-sm text-light-on-surface-variant">
                      Boleto Bancário
                    </span>
                  </div>
                </div>
              </div>

              <Link
                href={`/empresa/${params.companyId}/plano/trocar`}
                className="inline-flex w-full items-center justify-center rounded border border-light-outline py-2.5 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
              >
                Alterar forma de pagamento no checkout
              </Link>
            </section>

            <FiscalDataForm companyId={params.companyId} />
          </div>

          <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
            <div className="flex items-center justify-between gap-4 border-b border-light-outline-variant px-gutter-lg py-4">
              <h2 className="font-title text-title-lg text-navy-900">
                Faturas e notas fiscais
              </h2>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Últimos 12 meses
              </span>
            </div>
            <InvoiceHistoryTable
              invoices={invoices}
              onDownloadReceipt={(inv) => {
                if (inv.receiptUrl) window.open(inv.receiptUrl, "_blank", "noopener,noreferrer");
                else toast.info("Recibo disponível em breve.");
              }}
              onDownloadNfe={(inv) => {
                if (inv.nfeUrl) window.open(inv.nfeUrl, "_blank", "noopener,noreferrer");
                else toast.info("NF-e disponível em breve.");
              }}
            />
          </section>
        </div>
      )}
    </CompanyLayout>
  );
}
