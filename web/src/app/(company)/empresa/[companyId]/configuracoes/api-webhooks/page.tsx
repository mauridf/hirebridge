"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { ApiKeysTable } from "@/components/company/settings/api-keys-table";
import { WebhooksTable } from "@/components/company/settings/webhooks-table";
import { WebhookDeliveriesTable } from "@/components/company/settings/webhook-deliveries-table";
import {
  listCompanyApiKeys,
  listCompanyWebhooks,
  listWebhookDeliveries,
  type ApiKeyItem,
  type WebhookItem,
  type WebhookDelivery,
} from "@/lib/company-api";

export default function ApiWebhooksPage() {
  const params = useParams<{ companyId: string }>();
  const [apiKeys, setApiKeys] = React.useState<ApiKeyItem[]>([]);
  const [webhooks, setWebhooks] = React.useState<WebhookItem[]>([]);
  const [deliveries, setDeliveries] = React.useState<WebhookDelivery[]>([]);
  const [loading, setLoading] = React.useState(true);

  const reload = React.useCallback(async () => {
    try {
      const [keys, hooks, dels] = await Promise.all([
        listCompanyApiKeys(params.companyId).catch(() => []),
        listCompanyWebhooks(params.companyId).catch(() => []),
        listWebhookDeliveries(params.companyId, { limit: 20 }).catch(() => []),
      ]);
      setApiKeys(keys);
      setWebhooks(hooks);
      setDeliveries(dels);
    } catch {
      toast.error("Não foi possível carregar as integrações.");
    } finally {
      setLoading(false);
    }
  }, [params.companyId]);

  React.useEffect(() => {
    let active = true;

    async function fetchIntegrations() {
      try {
        const [keys, hooks, dels] = await Promise.all([
          listCompanyApiKeys(params.companyId).catch(() => []),
          listCompanyWebhooks(params.companyId).catch(() => []),
          listWebhookDeliveries(params.companyId, { limit: 20 }).catch(() => []),
        ]);
        if (active) {
          setApiKeys(keys);
          setWebhooks(hooks);
          setDeliveries(dels);
        }
      } catch {
        if (active) toast.error("Não foi possível carregar as integrações.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchIntegrations();
    return () => { active = false; };
  }, [params.companyId]);

  return (
    <CompanyLayout title="API e Webhooks">
      <div className="flex flex-col gap-gutter-lg">
        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
        ) : (
          <>
            <ApiKeysTable
              companyId={params.companyId}
              apiKeys={apiKeys}
              onChanged={reload}
            />
            <WebhooksTable
              companyId={params.companyId}
              webhooks={webhooks}
              onChanged={reload}
            />
            <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
              <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant px-gutter-lg py-4">
                <h2 className="font-headline text-headline-sm text-navy-900">
                  Entregas recentes de webhook
                </h2>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Últimas 24 horas
                </span>
              </div>
              <WebhookDeliveriesTable deliveries={deliveries} />
            </section>
          </>
        )}
      </div>
    </CompanyLayout>
  );
}