"use client";

import * as React from "react";
import {
  invoiceStatusLabel,
  invoiceStatusColor,
  paymentMethodLabel,
  planPriceLabel,
  type InvoiceItem,
} from "@/lib/company-api";
import { cn } from "@/lib/utils";

interface InvoiceHistoryTableProps {
  invoices: InvoiceItem[];
  onDownloadReceipt?: (invoice: InvoiceItem) => void;
  onDownloadNfe?: (invoice: InvoiceItem) => void;
}

export function InvoiceHistoryTable({
  invoices,
  onDownloadReceipt,
}: InvoiceHistoryTableProps) {
  if (invoices.length === 0) {
    return (
      <p className="px-gutter-lg py-6 font-body text-body-md text-light-on-surface-variant">
        Nenhuma fatura emitida ainda.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant">
            <th scope="col" className="px-4 py-3 font-label text-label-md">Competência</th>
            <th scope="col" className="px-4 py-3 font-label text-label-md">Meio</th>
            <th scope="col" className="px-4 py-3 font-label text-label-md">Valor</th>
            <th scope="col" className="px-4 py-3 font-label text-label-md">Status</th>
            <th scope="col" className="px-4 py-3 text-right font-label text-label-md">Comprovante</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">
          {invoices.map((inv) => (
            <tr key={inv.id}>
              <td className="px-4 py-3.5 font-body text-body-md tabular-nums text-navy-900">
                {new Date(inv.issuedAt).toLocaleDateString("pt-BR")}
              </td>
              <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant">
                {paymentMethodLabel(inv.paymentMethod)}
              </td>
              <td className="px-4 py-3.5 font-body text-body-md tabular-nums text-navy-900">
                {planPriceLabel(inv.amountCents)}
              </td>
              <td className="px-4 py-3.5">
                <span className={cn(
                  "inline-flex rounded-full px-2.5 py-0.5 font-label text-label-sm",
                  invoiceStatusColor(inv.status)
                )}>
                  {invoiceStatusLabel(inv.status)}
                </span>
              </td>
              <td className="px-4 py-3.5 text-right">
                {inv.status === "paid" ? (
                  <button
                    type="button"
                    onClick={() => onDownloadReceipt?.(inv)}
                    className="font-label text-label-md text-bridge-700 hover:underline"
                  >
                    Baixar NFS-e
                  </button>
                ) : (
                  <span className="font-body text-body-sm text-light-on-surface-variant">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
