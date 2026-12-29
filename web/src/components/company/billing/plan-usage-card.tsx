"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  planPriceLabel,
  subscriptionStatusLabel,
  subscriptionStatusColor,
  type SubscriptionDetail,
  type UsageSummary,
} from "@/lib/company-api";
import { cn } from "@/lib/utils";

interface PlanUsageCardProps {
  subscription: SubscriptionDetail;
  usage: UsageSummary;
  onUpgrade?: () => void;
}

function pct(used: number, limit: number | null): number {
  if (limit === null || limit === 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

export function PlanUsageCard({ subscription, usage, onUpgrade }: PlanUsageCardProps) {
  return (
    <article className="flex flex-col justify-between gap-5 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className={cn(
            "inline-flex rounded-full px-2.5 py-0.5 font-label text-label-sm",
            subscriptionStatusColor(subscription.status)
          )}>
            {subscriptionStatusLabel(subscription.status)}
          </span>
          <h2 className="mt-2 font-headline text-headline-md text-navy-900">
            Plano {subscription.planName}
          </h2>
          <p className="font-body text-body-md tabular-nums text-light-on-surface-variant">
            {planPriceLabel(subscription.priceCents)} / {subscription.billingCycle === "annual" ? "ano" : "mês"}
            {subscription.nextChargeAt && ` · Próxima cobrança em ${new Date(subscription.nextChargeAt).toLocaleDateString("pt-BR")}`}
          </p>
        </div>
        {onUpgrade && (
          <Button type="button" onClick={onUpgrade} className="shrink-0">
            Fazer upgrade
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-light-outline-variant pt-4 sm:grid-cols-3">
        <UsageBar
          label="Vagas ativas"
          used={usage.activeJobs.used}
          limit={usage.activeJobs.limit}
        />
        <UsageBar
          label="Usuários"
          used={usage.seats.used}
          limit={usage.seats.limit}
        />
        <UsageBar
          label="Créditos de IA"
          used={usage.aiCredits.used}
          limit={usage.aiCredits.limit}
        />
      </div>
    </article>
  );
}

function UsageBar({
  label,
  used,
  limit,
}: {
  label: string;
  used: number;
  limit: number | null;
}) {
  const isUnlimited = limit === null;
  const percent = pct(used, limit);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-label text-label-sm text-light-on-surface-variant">{label}</span>
      <p className="font-title text-title-md tabular-nums text-navy-900">
        {used.toLocaleString("pt-BR")} / {isUnlimited ? "∞" : limit.toLocaleString("pt-BR")}
      </p>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-light-surface-container">
        <div
          className="h-1.5 rounded-full bg-bridge-500"
          style={{ width: `${isUnlimited ? 100 : percent}%` }}
        />
      </div>
    </div>
  );
}
