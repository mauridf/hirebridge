"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { CompanyDataForm } from "@/components/company/settings/company-data-form";
import { LgpdPolicyForm } from "@/components/company/settings/lgpd-policy-form";
import { NotificationPreferences } from "@/components/company/settings/notification-preferences";
import { Button } from "@/components/ui/button";
import { getCompany, type CompanyDetail } from "@/lib/company-api";

export default function ConfiguracoesPage() {
  const params = useParams<{ companyId: string }>();
  const [company, setCompany] = React.useState<CompanyDetail | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const c = await getCompany(params.companyId);
        setCompany(c);
      } catch {
        toast.error("Não foi possível carregar a empresa.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.companyId]);

  return (
    <CompanyLayout title="Configurações da empresa">
      <div className="flex flex-col gap-gutter-lg">
        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
        ) : company ? (
          <>
            <CompanyDataForm company={company} onSaved={setCompany} />
            <LgpdPolicyForm companyId={params.companyId} />
            <NotificationPreferences companyId={params.companyId} />

            <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div>
                <h2 className="font-label text-label-lg text-navy-900">
                  Transferência de titularidade ou encerramento
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Transfira o papel de Owner para outro administrador ou solicite a exportação completa e encerramento da conta.
                </p>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => toast.info("Transferência de Owner — disponível na Fase 3.")}
                >
                  Transferir Owner
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="bg-danger-bg text-light-on-surface hover:bg-light-outline-variant"
                  onClick={() => toast.info("Encerramento de conta — disponível na Fase 3.")}
                >
                  Encerrar conta
                </Button>
              </div>
            </section>
          </>
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Empresa não encontrada.
          </p>
        )}
      </div>
    </CompanyLayout>
  );
}
