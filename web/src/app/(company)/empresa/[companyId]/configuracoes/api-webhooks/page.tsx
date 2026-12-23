"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { ApiKeysTable } from "@/components/company/settings/api-keys-table";
import { WebhooksTable } from "@/components/company/settings/webhooks-table";
import {
  listCompanyApiKeys,
  listCompanyWebhooks,
  type ApiKeyItem,
  type WebhookItem,
} from "@/lib/company-api";

export default function ApiWebhooksPage() {
  const params = useParams<{ companyId: string }>();
  const [apiKeys, setApiKeys] = React.useState<ApiKeyItem[]>([]);
  const [webhooks, setWebhooks] = React.useState<WebhookItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  const reload = React.useCallback(async () => {
    try {
      const [keys, hooks] = await Promise.all([
        listCompanyApiKeys(params.companyId).catch(() => []),
        listCompanyWebhooks(params.companyId).catch(() => []),
      ]);
      setApiKeys(keys);
      setWebhooks(hooks);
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
        const [keys, hooks] = await Promise.all([
          listCompanyApiKeys(params.companyId).catch(() => []),
          listCompanyWebhooks(params.companyId).catch(() => []),
        ]);
        if (active) {
          setApiKeys(keys);
          setWebhooks(hooks);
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
          </>
        )}
      </div>
    </CompanyLayout>
  );
}
