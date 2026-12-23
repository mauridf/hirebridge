"use client";

import * as React from "react";
import { toast } from "sonner";
import { Webhook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  webhookStatusColor,
  webhookStatusLabel,
  WEBHOOK_EVENTS,
  createWebhook,
  deleteWebhook,
  testWebhook,
  formatDateTimeBR,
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
    <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant p-gutter-lg">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">Webhooks</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Receba eventos do HireBridge em tempo real via HTTP POST assinado.
          </p>
        </div>
        <Button type="button" onClick={() => setCreating((v) => !v)} disabled={!!busyId}>
          <Webhook className="h-4 w-4" />
          {creating ? "Cancelar" : "Novo webhook"}
        </Button>
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className="mx-4 mt-4 flex flex-col gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4"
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

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-light-outline-variant bg-light-surface-container">
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">URL</th>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Eventos</th>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Última entrega</th>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
              <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {webhooks.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-gutter-lg py-6 font-body text-body-sm text-light-on-surface-variant">
                  Nenhum webhook configurado.
                </td>
              </tr>
            ) : (
              webhooks.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3.5">
                    <p className="font-mono text-mono-md text-navy-900">{item.url}</p>
                    {item.description && (
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {item.description}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-mono-md text-light-on-surface-variant">
                    {item.events.join(", ")}
                  </td>
                  <td className="px-4 py-3.5 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                    {formatDateTimeBR(item.lastDeliveryAt)}
                    {item.lastDeliveryStatus && (
                      <span
                        className={cn(
                          "ml-2 rounded px-1.5 py-0.5 font-label text-label-sm",
                          item.lastDeliveryStatus === "success"
                            ? "bg-success-bg text-light-on-surface"
                            : "bg-danger-bg text-light-on-surface"
                        )}
                      >
                        {item.lastDeliveryStatus === "success" ? "OK" : "Falha"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={cn(
                        "rounded px-2.5 py-1 font-label text-label-sm",
                        webhookStatusColor(item.status)
                      )}
                    >
                      {webhookStatusLabel(item.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === item.id}
                        onClick={() => handleTest(item)}
                      >
                        Testar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === item.id}
                        onClick={() => handleDelete(item)}
                      >
                        Remover
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
