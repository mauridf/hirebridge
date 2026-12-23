"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { PlansGrid } from "@/components/company/billing/plans-grid";
import { ProrationSimulation } from "@/components/company/billing/proration-simulation";
import {
  listPlans,
  getSubscription,
  type PlanItem,
  type SubscriptionDetail,
} from "@/lib/company-api";

export default function TrocarPlanoPage() {
  const params = useParams<{ companyId: string }>();
  const [plans, setPlans] = React.useState<PlanItem[]>([]);
  const [subscription, setSubscription] = React.useState<SubscriptionDetail | null>(null);
  const [billingCycle, setBillingCycle] = React.useState<"monthly" | "annual">("annual");
  const [loading, setLoading] = React.useState(true);

  const reload = React.useCallback(async () => {
    try {
      const [p, s] = await Promise.all([
        listPlans().catch(() => []),
        getSubscription(params.companyId).catch(() => null),
      ]);
      setPlans(p);
      setSubscription(s);
    } catch {
      toast.error("Não foi possível carregar os planos.");
    } finally {
      setLoading(false);
    }
  }, [params.companyId]);

  React.useEffect(() => {
    let active = true;

    async function fetchPlans() {
      try {
        const [p, s] = await Promise.all([
          listPlans().catch(() => []),
          getSubscription(params.companyId).catch(() => null),
        ]);
        if (active) {
          setPlans(p);
          setSubscription(s);
        }
      } catch {
        if (active) toast.error("Não foi possível carregar os planos.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchPlans();
    return () => { active = false; };
  }, [params.companyId]);

  return (
    <CompanyLayout title="Trocar plano">
      {loading ? (
        <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
      ) : (
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-headline-sm text-navy-900">
                Escolha o plano ideal para a sua empresa
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Upgrades são aplicados imediatamente com cobrança proporcional (pro-rata) via Asaas.
              </p>
            </div>
            <div className="inline-flex items-center rounded-md border border-light-outline-variant bg-light-surface p-1">
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={
                  billingCycle === "monthly"
                    ? "rounded bg-navy-900 px-3.5 py-1.5 font-label text-label-md text-dark-on-surface"
                    : "rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant"
                }
              >
                Mensal
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("annual")}
                className={
                  billingCycle === "annual"
                    ? "rounded bg-navy-900 px-3.5 py-1.5 font-label text-label-md text-dark-on-surface"
                    : "rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant"
                }
              >
                Anual (-20%)
              </button>
            </div>
          </div>

          <PlansGrid
            companyId={params.companyId}
            plans={plans}
            currentSubscription={subscription}
            billingCycle={billingCycle}
            onChanged={reload}
          />

          {subscription && (
            <ProrationSimulation
              fromPlanName={subscription.planName}
              toPlanName="Scale"
              creditCents={32200}
              immediateChargeCents={28000}
              nextRenewalAt={subscription.nextChargeAt ?? subscription.currentPeriodEnd}
              onConfirm={() => {
                toast.info("Confirmação de upgrade — implementação completa na Fase 3.");
              }}
            />
          )}
        </div>
      )}
    </CompanyLayout>
  );
}
