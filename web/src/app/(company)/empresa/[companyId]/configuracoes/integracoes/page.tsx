"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { IntegrationsGrid } from "@/components/company/settings/integrations-grid";
import {
  listCompanyIntegrations,
  type IntegrationItem,
} from "@/lib/company-api";

export default function IntegracoesPage() {
  const params = useParams<{ companyId: string }>();
  const [integrations, setIntegrations] = React.useState<IntegrationItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  const reload = React.useCallback(async () => {
    try {
      const items = await listCompanyIntegrations(params.companyId);
      setIntegrations(items);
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
        const items = await listCompanyIntegrations(params.companyId);
        if (active) setIntegrations(items);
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
    <CompanyLayout title="Integrações e calendário">
      {loading ? (
        <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
      ) : (
        <IntegrationsGrid
          companyId={params.companyId}
          integrations={integrations}
          onChanged={reload}
        />
      )}
    </CompanyLayout>
  );
}
