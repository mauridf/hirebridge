"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { planPriceLabel } from "@/lib/company-api";

interface ProrationSimulationProps {
  fromPlanName: string;
  toPlanName: string;
  creditCents: number;
  immediateChargeCents: number;
  nextRenewalAt: string;
  onConfirm?: () => void;
}

export function ProrationSimulation({
  fromPlanName,
  toPlanName,
  creditCents,
  immediateChargeCents,
  nextRenewalAt,
  onConfirm,
}: ProrationSimulationProps) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
      <div className="flex flex-col gap-1">
        <h3 className="font-title text-title-md text-navy-900">
          Simulação de upgrade imediato ({fromPlanName} → {toPlanName} Anual)
        </h3>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Crédito proporcional:{" "}
          <strong className="tabular-nums text-navy-900">
            {planPriceLabel(creditCents)}
          </strong>
          . Cobrança única hoje de{" "}
          <strong className="tabular-nums text-navy-900">
            {planPriceLabel(immediateChargeCents)}
          </strong>{" "}
          e próxima renovação em{" "}
          <span className="font-mono text-mono-md">
            {new Date(nextRenewalAt).toLocaleDateString("pt-BR")}
          </span>
          .
        </p>
      </div>
      <Button type="button" onClick={onConfirm}>
        Confirmar upgrade
      </Button>
    </section>
  );
}
