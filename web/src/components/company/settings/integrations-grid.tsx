"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  connectIntegration,
  disconnectIntegration,
  syncCompanyIntegrations,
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

const ACCOUNT_PLACEHOLDER: Record<string, string> = {
  google_calendar: "agenda@suaempresa.com.br",
  outlook: "usuario@suaempresa.com",
  smtp: "recrutamento@suaempresa.com.br",
  slack: "#recrutamento",
};

const ACCOUNT_LABEL: Record<string, string> = {
  google_calendar: "Conta Google / agenda",
  outlook: "Conta Microsoft 365",
  smtp: "E-mail remetente",
  slack: "Canal ou workspace",
};

export function IntegrationsGrid({
  companyId,
  integrations,
  onChanged,
}: IntegrationsGridProps) {
  const [busyKind, setBusyKind] = React.useState<string | null>(null);
  const [syncing, setSyncing] = React.useState(false);
  const [editingKind, setEditingKind] = React.useState<string | null>(null);
  const [accountInput, setAccountInput] = React.useState("");

  function openConfig(item: IntegrationItem) {
    setEditingKind(item.kind);
    setAccountInput(item.account ?? "");
  }

  async function handleConnect(item: IntegrationItem) {
    setBusyKind(item.kind);
    try {
      await connectIntegration(companyId, item.kind, {
        account: accountInput.trim() || undefined,
      });
      toast.success(`${item.name} conectado.`);
      setEditingKind(null);
      setAccountInput("");
      onChanged();
    } catch {
      toast.error(`Não foi possível conectar ${item.name}.`);
    } finally {
      setBusyKind(null);
    }
  }

  async function handleDisconnect(item: IntegrationItem) {
    if (!window.confirm(`Desconectar ${item.name}?`)) return;
    setBusyKind(item.kind);
    try {
      await disconnectIntegration(companyId, item.kind);
      toast.success(`${item.name} desconectado.`);
      if (editingKind === item.kind) setEditingKind(null);
      onChanged();
    } catch {
      toast.error(`Não foi possível desconectar ${item.name}.`);
    } finally {
      setBusyKind(null);
    }
  }

  async function handleSync() {
    setSyncing(true);
    try {
      await syncCompanyIntegrations(companyId);
      toast.success("Integrações sincronizadas.");
      onChanged();
    } catch {
      toast.error("Não foi possível sincronizar as integrações.");
    } finally {
      setSyncing(false);
    }
  }

  const connectedCount = integrations.filter((i) => i.status === "connected").length;
  const lastSync = integrations
    .map((i) => i.lastSyncAt)
    .filter((v): v is string => Boolean(v))
    .sort()
    .pop();

  if (integrations.length === 0) {
    return (
      <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Nenhuma integração disponível para esta empresa no momento.
        </p>
      </section>
    );
  }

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
              {connectedCount} de {integrations.length} integrações conectadas
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {lastSync
                ? `Última sincronização em ${formatDateTimeBR(lastSync)}`
                : "Nenhuma sincronização registrada ainda."}
            </p>
          </div>
        </div>
        <Button type="button" variant="outline" onClick={handleSync} disabled={syncing}>
          {syncing ? "Sincronizando..." : "Sincronizar agora"}
        </Button>
      </section>

      <section className="grid grid-cols-1 gap-gutter-md lg:grid-cols-2">
        {integrations.map((item) => {
          const busy = busyKind === item.kind;
          const connected = item.status === "connected";
          const editing = editingKind === item.kind;
          const metadataEntries = Object.entries(item.metadata ?? {});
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
                        {!["google_calendar", "outlook", "smtp", "slack"].includes(item.kind) && "extension"}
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

                {(metadataEntries.length > 0 || item.lastSyncAt) && (
                  <dl className="flex flex-col gap-1 rounded bg-light-surface-container-low p-2.5 font-body text-body-sm">
                    {metadataEntries.map(([key, value]) => (
                      <div key={key} className="flex flex-wrap justify-between gap-2">
                        <dt className="text-light-on-surface-variant">{key}</dt>
                        <dd className="text-light-on-surface">{String(value)}</dd>
                      </div>
                    ))}
                    {item.lastSyncAt && (
                      <div className="flex flex-wrap justify-between gap-2">
                        <dt className="text-light-on-surface-variant">Última sincronização</dt>
                        <dd className="text-light-on-surface">{formatDateTimeBR(item.lastSyncAt)}</dd>
                      </div>
                    )}
                  </dl>
                )}

                {editing && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleConnect(item);
                    }}
                    className="flex flex-col gap-2 rounded border border-bridge-500 bg-light-surface-container-low p-3"
                  >
                    <Label htmlFor={`integration-account-${item.kind}`}>
                      {ACCOUNT_LABEL[item.kind] ?? "Conta"}
                    </Label>
                    <Input
                      id={`integration-account-${item.kind}`}
                      value={accountInput}
                      onChange={(e) => setAccountInput(e.target.value)}
                      placeholder={ACCOUNT_PLACEHOLDER[item.kind] ?? "Conta ou identificador"}
                      disabled={busy}
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingKind(null)}
                        disabled={busy}
                      >
                        Cancelar
                      </Button>
                      <Button type="submit" size="sm" disabled={busy}>
                        {busy ? "Salvando..." : connected ? "Reconectar" : "Conectar"}
                      </Button>
                    </div>
                  </form>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-light-outline-variant pt-3">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {item.lastSyncAt
                    ? `Sincronizado em ${formatDateTimeBR(item.lastSyncAt)}`
                    : item.status === "connected"
                      ? "Conectado"
                      : "Não conectado"}
                </span>
                <div className="flex items-center gap-2">
                  {connected ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => openConfig(item)}
                      >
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
                      onClick={() => openConfig(item)}
                    >
                      Conectar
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
