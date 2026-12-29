"use client";

import * as React from "react";
import { Check, Share2 } from "lucide-react";

interface ShareJobButtonProps {
  title: string;
}

type ShareStatus = "idle" | "shared" | "copied" | "error";

export function ShareJobButton({ title }: ShareJobButtonProps) {
  const [status, setStatus] = React.useState<ShareStatus>("idle");

  const copyToClipboard = async (url: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        return true;
      }
    } catch {
      // tenta o fallback abaixo
    }
    try {
      const textarea = document.createElement("textarea");
      textarea.value = url;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "0";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      textarea.setSelectionRange(0, url.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleShare = async () => {
    const url = window.location.href;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title,
          text: `${title} — vaga aberta no HireBridge`,
          url,
        });
        setStatus("shared");
        return;
      } catch (error) {
        // Usuário cancelou o compartilhamento nativo: não mostra erro.
        if (error instanceof DOMException && error.name === "AbortError") return;
        // Outros erros: cai para a cópia do link.
      }
    }

    const copied = await copyToClipboard(url);
    setStatus(copied ? "copied" : "error");
  };

  const message =
    status === "copied"
      ? "Link da vaga copiado para a área de transferência."
      : status === "shared"
        ? "Vaga compartilhada."
        : status === "error"
          ? "Não foi possível compartilhar. Copie o endereço da barra do navegador."
          : "";

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleShare}
        className="inline-flex items-center gap-1.5 rounded border border-light-outline bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
      >
        {status === "copied" || status === "shared" ? (
          <Check className="h-4 w-4 text-success" aria-hidden="true" />
        ) : (
          <Share2 className="h-4 w-4" aria-hidden="true" />
        )}
        Compartilhar
      </button>
      <span
        role="status"
        aria-live="polite"
        className={
          "max-w-[260px] text-right font-body text-body-sm " +
          (status === "error" ? "font-medium text-navy-900" : "text-light-on-surface-variant")
        }
      >
        {message}
      </span>
    </div>
  );
}
