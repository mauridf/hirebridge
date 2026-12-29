"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ExternalLink, Copy, Send, Settings } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LandingStatusBarProps {
  companyId?: string;
  slug?: string;
  status: "draft" | "published" | string;
  publicUrl: string;
  onPublish: () => void;
  onUnpublish: () => void;
  saving?: boolean;
}

export function LandingStatusBar({
  companyId,
  slug,
  status,
  publicUrl,
  onPublish,
  onUnpublish,
  saving,
}: LandingStatusBarProps) {
  const isPublished = status === "published";

  function copyLink() {
    navigator.clipboard.writeText(publicUrl).then(
      () => toast.success("Link copiado."),
      () => toast.error("Não foi possível copiar o link.")
    );
  }

  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={cn(
            "inline-flex rounded-full px-2.5 py-0.5 font-label text-label-sm",
            isPublished
              ? "bg-success-bg text-light-on-surface"
              : "bg-light-surface-container text-light-on-surface-variant"
          )}
        >
          {isPublished ? "Publicada" : "Rascunho"}
        </span>
        <span className="font-mono text-mono-md text-bridge-700">
          {publicUrl}
        </span>
        <button
          type="button"
          onClick={copyLink}
          className="inline-flex items-center gap-1 rounded border border-light-outline px-2.5 py-1 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low"
        >
          <Copy className="h-3.5 w-3.5" />
          Copiar link
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {companyId && (
          <Link
            href={`/empresa/${companyId}/landing`}
            className={buttonVariants({ variant: "ghost" })}
          >
            Visão geral
          </Link>
        )}
        {companyId && (
          <Link
            href={`/empresa/${companyId}/dominio`}
            className={buttonVariants({ variant: "outline" })}
          >
            <Settings className="h-4 w-4" />
            Domínio próprio
          </Link>
        )}
        {slug && (
          <Link
            href={`/empresas/${slug}`}
            target="_blank"
            className={buttonVariants({ variant: "outline" })}
          >
            <ExternalLink className="h-4 w-4" />
            Abrir página pública
          </Link>
        )}
        {isPublished ? (
          <Button type="button" variant="outline" onClick={onUnpublish} disabled={saving}>
            Despublicar
          </Button>
        ) : (
          <Button type="button" onClick={onPublish} disabled={saving}>
            <Send className="h-4 w-4" />
            {saving ? "Publicando..." : "Publicar alterações"}
          </Button>
        )}
      </div>
    </section>
  );
}
