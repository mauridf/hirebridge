"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  httpStatusColor,
  httpStatusLabel,
  formatDateTimeBR,
  type WebhookDelivery,
} from "@/lib/company-api";
import { cn } from "@/lib/utils";

interface WebhookDeliveriesTableProps {
  deliveries: WebhookDelivery[];
}

export function WebhookDeliveriesTable({ deliveries }: WebhookDeliveriesTableProps) {
  const [openPayloadId, setOpenPayloadId] = React.useState<string | null>(null);

  if (deliveries.length === 0) {
    return (
      <p className="px-gutter-lg py-6 font-body text-body-md text-light-on-surface-variant">
        Nenhuma entrega registrada nas últimas 24 horas.
      </p>
    );
  }

  function copyPayload(payloadJson?: string) {
    if (!payloadJson) return;
    navigator.clipboard.writeText(payloadJson).then(
      () => toast.success("Payload copiado."),
      () => toast.error("Não foi possível copiar.")
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-light-outline-variant bg-light-surface-container">
            <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Evento</th>
            <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Destino</th>
            <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status HTTP</th>
            <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Latência</th>
            <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Data/Hora</th>
            <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Payload</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">
          {deliveries.map((d) => (
            <React.Fragment key={d.id}>
              <tr>
                <td className="px-4 py-3 font-mono text-mono-md text-navy-900">{d.event}</td>
                <td className="px-4 py-3 font-mono text-mono-md text-light-on-surface-variant">
                  {d.destination}
                </td>
                <td className="px-4 py-3">
                  <span className={cn(
                    "inline-flex rounded px-2 py-0.5 font-mono text-mono-md",
                    httpStatusColor(d.httpStatus)
                  )}>
                    {httpStatusLabel(d.httpStatus)}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                  {d.latencyMs.toLocaleString("pt-BR")} ms
                </td>
                <td className="px-4 py-3 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                  {formatDateTimeBR(d.deliveredAt)}
                </td>
                <td className="px-4 py-3 text-right">
                  {d.payloadJson ? (
                    <button
                      type="button"
                      onClick={() =>
                        setOpenPayloadId(openPayloadId === d.id ? null : d.id)
                      }
                      className="font-label text-label-sm text-bridge-700 hover:underline"
                    >
                      {openPayloadId === d.id ? "Ocultar JSON" : "Ver JSON"}
                    </button>
                  ) : (
                    <span className="font-body text-body-sm text-light-on-surface-variant">—</span>
                  )}
                </td>
              </tr>
              {openPayloadId === d.id && d.payloadJson && (
                <tr>
                  <td colSpan={6} className="bg-light-surface-container-low px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <pre className="flex-1 overflow-x-auto rounded bg-navy-900 p-3 font-mono text-mono-md text-dark-on-surface">
                        {formatJson(d.payloadJson)}
                      </pre>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => copyPayload(d.payloadJson)}
                      >
                        Copiar
                      </Button>
                    </div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}
