"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  connectIntegration,
  disconnectIntegration,
  integrationStatusColor,
  integrationStatusLabel,
  formatDateTimeBR,
  type IntegrationItem,
} from "@/lib/company-api";
import { cn } from "@/lib/utils";

interface IntegrationsGridProps {
  companyId: string;
  integrations: IntegrationItem[];
  onChanged: () => void;
}

export function IntegrationsGrid({
  companyId,
  integrations,
  onChanged,
}: IntegrationsGridProps) {
  const [busyKind, setBusyKind] = React.useState<string | null>(null);

  async function handleConnect(item: IntegrationItem) {
    setBusyKind(item.kind);
    try {
      await connectIntegration(companyId, item.kind);
      toast.success(`${item.name} conectado (mock).`);
      onChanged();
    } catch {
      toast.error("Não foi possível conectar.");
    } finally {
      setBusyKind(null);
    }
  }

  async function handleDisconnect(item: IntegrationItem) {
    if (!window.confirm(`Desconectar ${item.name}?`)) return;
    setBusyKind(item.kind);
    try {
      await disconnectIntegration(companyId, item.kind);
      toast.success(`${item.name} desconectado (mock).`);
      onChanged();
    } catch {
      toast.error("Não foi possível desconectar.");
    } finally {
      setBusyKind(null);
    }
  }

  const connectedCount = integrations.filter((i) => i.status === "connected").length;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-md">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-success-bg text-light-on-surface">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              sync_saved_locally
            </span>
          </div>
          <div>
            <p className="font-label text-label-md text-navy-900">
              {connectedCount} integrações ativas e sincronizadas
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Última verificação de agenda e DNS realizada recentemente.
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" onClick={onChanged}>
          Sincronizar agora
        </Button>
      </section>

      <section className="grid grid-cols-1 gap-gutter-md lg:grid-cols-2">
        {integrations.map((item) => {
          const busy = busyKind === item.kind;
          const connected = item.status === "connected";
          return (
            <article
              key={item.id}
              className="flex h-full flex-col justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-light-surface-container text-navy-900">
                      <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                        {item.kind === "google_calendar" && "calendar_month"}
                        {item.kind === "outlook" && "video_call"}
                        {item.kind === "smtp" && "mail"}
                        {item.kind === "slack" && "forum"}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-label text-label-lg text-navy-900">
                        {item.name}
                      </h3>
                      {item.account && (
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {item.account}
                        </p>
                      )}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded px-2.5 py-1 font-label text-label-sm",
                      integrationStatusColor(item.status)
                    )}
                  >
                    {integrationStatusLabel(item.status)}
                  </span>
                </div>
                <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
                  {item.description}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-light-outline-variant pt-3">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {item.metadata?.linkedCalendars ??
                    item.metadata?.deliveryRate ??
                    item.metadata?.channels ??
                    item.metadata?.auth ??
                    formatDateTimeBR(item.lastSyncAt)}
                </span>
                <div className="flex items-center gap-2">
                  {connected ? (
                    <>
                      <Button type="button" variant="outline" size="sm" disabled={busy}>
                        Configurar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => handleDisconnect(item)}
                      >
                        {busy ? "..." : "Desconectar"}
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => handleConnect(item)}
                    >
                      {busy ? "Conectando..." : "Conectar"}
                    </Button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
