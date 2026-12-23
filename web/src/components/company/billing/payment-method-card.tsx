"use client";

import * as React from "react";
import type { SubscriptionDetail } from "@/lib/company-api";

interface PaymentMethodCardProps {
  subscription: SubscriptionDetail;
  onChange?: () => void;
}

export function PaymentMethodCard({ subscription, onChange }: PaymentMethodCardProps) {
  const pm = subscription.paymentMethod;
  return (
    <article className="flex flex-col justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-headline text-headline-sm text-navy-900">
          Pagamento via Asaas
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          {pm?.kind === "credit_card"
            ? `Cartão corporativo ${pm.brand ?? ""} terminado em ${pm.last4 ?? "••••"}`
            : pm?.kind === "pix"
              ? "Pagamento via PIX"
              : pm?.kind === "boleto"
                ? "Pagamento via boleto bancário"
                : "Nenhum método configurado"}
        </p>
      </div>

      {pm && pm.kind === "credit_card" && (
        <div className="flex items-center justify-between rounded border border-light-outline-variant bg-light-surface-container-low p-3.5">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-title-lg text-bridge-700" aria-hidden="true">
              credit_card
            </span>
            <span className="font-mono text-mono-md tabular-nums text-navy-900">
              •••• {pm.last4 ?? "••••"}
              {pm.expiresAt && ` · Val ${pm.expiresAt}`}
            </span>
          </div>
          {onChange && (
            <button
              type="button"
              onClick={onChange}
              className="font-label text-label-sm text-bridge-700 hover:underline"
            >
              Alterar
            </button>
          )}
        </div>
      )}

      <p className="font-body text-body-sm text-light-on-surface-variant">
        Também aceita PIX ou boleto mensal com emissão automática de NFS-e.
      </p>
    </article>
  );
}
