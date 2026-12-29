"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { IntegrationsGrid } from "@/components/company/settings/integrations-grid";
import { Button } from "@/components/ui/button";
import {
  listCompanyIntegrations,
  type IntegrationItem,
} from "@/lib/company-api";

export default function IntegracoesPage() {
  const params = useParams<{ companyId: string }>();
  const [integrations, setIntegrations] = React.useState<IntegrationItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);

  const reload = React.useCallback(async () => {
    try {
      const items = await listCompanyIntegrations(params.companyId);
      setIntegrations(items);
      setError(false);
    } catch {
      setError(true);
      toast.error("Não foi possível carregar as integrações.");
    } finally {
      setLoading(false);
    }
  }, [params.companyId]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const items = await listCompanyIntegrations(params.companyId);
        if (!active) return;
        setIntegrations(items);
        setError(false);
      } catch {
        if (active) {
          setError(true);
          toast.error("Não foi possível carregar as integrações.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.companyId]);

  return (
    <CompanyLayout title="Integrações e calendário">
      {loading ? (
        <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
      ) : error ? (
        <div className="flex flex-col items-start gap-2">
          <p role="alert" className="font-body text-body-md text-danger">
            Não foi possível carregar as integrações.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => void reload()}>
            Tentar novamente
          </Button>
        </div>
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
