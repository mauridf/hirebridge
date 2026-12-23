"use client";

import * as React from "react";
import { toast } from "sonner";
import { Webhook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  WEBHOOK_EVENTS,
  createWebhook,
  deleteWebhook,
  testWebhook,
  type WebhookItem,
} from "@/lib/company-api";
import { cn } from "@/lib/utils";

interface WebhooksTableProps {
  companyId: string;
  webhooks: WebhookItem[];
  onChanged: () => void;
}

export function WebhooksTable({ companyId, webhooks, onChanged }: WebhooksTableProps) {
  const [creating, setCreating] = React.useState(false);
  const [url, setUrl] = React.useState("");
  const [events, setEvents] = React.useState<string[]>(["application.created"]);
  const [description, setDescription] = React.useState("");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  function toggleEvent(e: string) {
    setEvents((prev) =>
      prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e]
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || !/^https?:\/\//i.test(url.trim())) {
      toast.error("Informe uma URL válida (http:// ou https://).");
      return;
    }
    if (events.length === 0) {
      toast.error("Selecione ao menos um evento.");
      return;
    }
    setBusyId("__create__");
    try {
      await createWebhook(companyId, {
        url: url.trim(),
        events,
        description: description.trim() || undefined,
      });
      toast.success("Webhook criado.");
      setUrl("");
      setEvents(["application.created"]);
      setDescription("");
      setCreating(false);
      onChanged();
    } catch {
      toast.error("Não foi possível criar o webhook.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleTest(item: WebhookItem) {
    setBusyId(item.id);
    try {
      await testWebhook(item.id);
      toast.success("Evento de teste enviado.");
    } catch {
      toast.error("Não foi possível testar o webhook.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: WebhookItem) {
    if (!window.confirm(`Remover o webhook ${item.url}?`)) return;
    setBusyId(item.id);
    try {
      await deleteWebhook(item.id);
      toast.success("Webhook removido.");
      onChanged();
    } catch {
      toast.error("Não foi possível remover o webhook.");
    } finally {
      setBusyId(null);
    }
  }

    return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">Endpoints de Webhook</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Receba eventos assinados com HMAC-SHA256 (
            <span className="font-mono text-mono-md text-navy-900">X-HireBridge-Signature</span>
            ) com retentativa automática.
          </p>
        </div>
        <Button type="button" onClick={() => setCreating((v) => !v)} disabled={!!busyId}>
          <Webhook className="h-4 w-4" />
          {creating ? "Cancelar" : "Adicionar endpoint"}
        </Button>
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className="flex flex-col gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="wh-url">URL de destino</Label>
            <Input
              id="wh-url"
              type="url"
              placeholder="https://seu-sistema.com.br/webhooks/hirebridge"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={busyId === "__create__"}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="wh-desc">Descrição (opcional)</Label>
            <Input
              id="wh-desc"
              placeholder="Ex.: Sincronizar candidaturas com o ERP"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={busyId === "__create__"}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Eventos</Label>
            <div className="flex flex-wrap gap-2">
              {WEBHOOK_EVENTS.map((ev) => (
                <label
                  key={ev}
                  className="inline-flex cursor-pointer items-center gap-2 rounded border border-light-outline bg-light-surface px-2.5 py-1"
                >
                  <input
                    type="checkbox"
                    checked={events.includes(ev)}
                    onChange={() => toggleEvent(ev)}
                    className="rounded border-light-outline text-light-primary focus:outline-none"
                  />
                  <span className="font-mono text-mono-md text-navy-900">{ev}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={busyId === "__create__"}>
              {busyId === "__create__" ? "Criando..." : "Criar webhook"}
            </Button>
          </div>
        </form>
      )}

      {webhooks.length === 0 ? (
        <p className="px-gutter-lg py-6 font-body text-body-md text-light-on-surface-variant">
          Nenhum webhook configurado.
        </p>
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-gutter-md lg:grid-cols-2">
          {webhooks.map((item) => {
            const busy = busyId === item.id;
            const failed = item.lastDeliveryStatus === "failed";
            return (
              <article
                key={item.id}
                className="flex h-full flex-col justify-between gap-3 rounded border border-light-outline-variant p-4"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "rounded px-2.5 py-0.5 font-label text-label-sm",
                        failed
                          ? "bg-warning-bg text-light-on-surface"
                          : "bg-success-bg text-light-on-surface"
                      )}
                    >
                      {failed ? "Atenção · falha recente" : "Ativo"}
                    </span>
                    {item.secret && (
                      <span className="font-mono text-mono-md text-light-on-surface-variant">
                        {item.secret}
                      </span>
                    )}
                  </div>
                  <p className="break-all font-mono text-mono-md text-navy-900">
                    {item.url}
                  </p>
                  {item.description && (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {item.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.events.map((ev) => (
                      <span
                        key={ev}
                        className="rounded bg-light-surface-container px-2 py-0.5 font-mono text-mono-md text-navy-900"
                      >
                        {ev}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 border-t border-light-outline-variant pt-3">
                  {failed ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => handleTest(item)}
                    >
                      {busy ? "..." : "Reprocessar fila"}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => handleTest(item)}
                    >
                      {busy ? "..." : "Testar envio"}
                    </Button>
                  )}
                  <Button type="button" variant="outline" size="sm" disabled={busy}>
                    Editar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => handleDelete(item)}
                  >
                    Remover
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
