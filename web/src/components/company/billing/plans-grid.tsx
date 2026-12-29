"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  planPriceLabel,
  checkoutSubscription,
  type PlanItem,
  type SubscriptionDetail,
} from "@/lib/company-api";
import { cn } from "@/lib/utils";

interface PlansGridProps {
  companyId: string;
  plans: PlanItem[];
  currentSubscription: SubscriptionDetail | null;
  billingCycle: "monthly" | "annual";
  onChanged: () => void;
}

export function PlansGrid({
  companyId,
  plans,
  currentSubscription,
  billingCycle,
  onChanged,
}: PlansGridProps) {
  const [busyCode, setBusyCode] = React.useState<string | null>(null);

  async function handleSelect(plan: PlanItem) {
    if (plan.code === currentSubscription?.planCode) return;
    setBusyCode(plan.code);
    try {
      const result = await checkoutSubscription(companyId, {
        planCode: plan.code,
        billingCycle,
        paymentMethod: "credit_card",
      });
      if (result.checkoutUrl) {
        window.open(result.checkoutUrl, "_blank", "noopener,noreferrer");
        toast.success("Checkout aberto em nova aba.");
      } else {
        toast.success("Plano atualizado.");
      }
      onChanged();
    } catch {
      toast.error("Não foi possível iniciar o checkout.");
    } finally {
      setBusyCode(null);
    }
  }

  if (plans.length === 0) {
    return (
      <p className="font-body text-body-sm text-light-on-surface-variant">
        Nenhum plano disponível no momento.
      </p>
    );
  }

  const currentPlan = plans.find((p) => p.code === currentSubscription?.planCode) ?? null;

  function actionLabel(plan: PlanItem, isCurrent: boolean): string {
    if (isCurrent) return "Assinatura ativa";
    if (!currentPlan) return `Trocar para ${plan.name}`;
    if (plan.priceMonthlyCents > currentPlan.priceMonthlyCents) {
      return `Fazer upgrade para ${plan.name}`;
    }
    if (plan.priceMonthlyCents < currentPlan.priceMonthlyCents) {
      return `Fazer downgrade para ${plan.name}`;
    }
    return `Trocar para ${plan.name}`;
  }

  return (
    <section className="grid grid-cols-1 items-stretch gap-gutter-md md:grid-cols-4">
      {plans.map((plan) => {
        const isCurrent = plan.code === currentSubscription?.planCode;
        const isRecommended = plan.recommended && !isCurrent;
        const isAnnual = billingCycle === "annual" && Boolean(plan.priceAnnualCents);
        const priceCents = isAnnual
          ? (plan.priceAnnualCents as number)
          : plan.priceMonthlyCents;
        const busy = busyCode === plan.code;

        return (
          <article
            key={plan.code}
            className={cn(
              "flex flex-col justify-between gap-4 rounded-md p-gutter-lg",
              isRecommended
                ? "bg-navy-900 text-dark-on-surface"
                : "border border-light-outline-variant bg-light-surface",
              isCurrent && "border-2 border-bridge-500"
            )}
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3
                  className={cn(
                    "font-title text-title-lg",
                    isRecommended ? "text-dark-on-surface" : "text-navy-900"
                  )}
                >
                  {plan.name}
                </h3>
                {isCurrent && (
                  <span className="inline-flex rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container">
                    Plano atual
                  </span>
                )}
                {isRecommended && (
                  <span className="inline-flex rounded-full bg-dark-primary-container px-2.5 py-0.5 font-label text-label-sm text-dark-on-primary-container">
                    Recomendado
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-1">
                <span
                  className={cn(
                    "font-headline text-headline-md tabular-nums",
                    isRecommended ? "text-dark-on-surface" : "text-navy-900"
                  )}
                >
                  {plan.priceMonthlyCents > 0
                    ? planPriceLabel(priceCents)
                    : "Sob consulta"}
                </span>
                {plan.priceMonthlyCents > 0 && (
                  <span
                    className={cn(
                      "font-body text-body-sm",
                      isRecommended ? "text-dark-on-surface-variant" : "text-light-on-surface-variant"
                    )}
                  >
                    /{isAnnual ? "ano" : "mês"}
                  </span>
                )}
              </div>
              {isAnnual && plan.priceMonthlyCents > 0 && (
                <p
                  className={cn(
                    "font-body text-body-sm tabular-nums",
                    isRecommended ? "text-dark-on-surface-variant" : "text-light-on-surface-variant"
                  )}
                >
                  Equivale a {planPriceLabel(Math.round(priceCents / 12))}/mês
                </p>
              )}

              <p
                className={cn(
                  "font-body text-body-sm",
                  isRecommended ? "text-dark-on-surface-variant" : "text-light-on-surface-variant"
                )}
              >
                {plan.description}
              </p>

              <ul
                className={cn(
                  "flex flex-col gap-2 border-t pt-2 font-body text-body-sm",
                  isRecommended
                    ? "border-dark-outline-variant text-dark-on-surface"
                    : "border-light-outline-variant text-light-on-surface"
                )}
              >
                {plan.features.map((f) => (
                  <li key={f}>• {f}</li>
                ))}
              </ul>
            </div>

            <Button
              type="button"
              variant={isRecommended ? "default" : "outline"}
              disabled={isCurrent || busy}
              onClick={() => handleSelect(plan)}
              className="w-full"
            >
              {busy ? "Processando..." : actionLabel(plan, isCurrent)}
            </Button>
          </article>
        );
      })}
    </section>
  );
}
