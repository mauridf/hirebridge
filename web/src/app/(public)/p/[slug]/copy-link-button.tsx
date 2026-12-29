"use client";

import * as React from "react";
import { Check, Link2 } from "lucide-react";

export function CopyProfileLink() {
  const [status, setStatus] = React.useState<"idle" | "copied" | "error">("idle");

  const copyLink = async () => {
    const url = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setStatus("copied");
        return;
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
      setStatus(ok ? "copied" : "error");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex h-10 items-center gap-1.5 rounded border border-light-outline bg-light-surface px-4 font-label text-label-md text-navy-900 transition-colors hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
      >
        {status === "copied" ? (
          <Check className="h-4 w-4 text-success" aria-hidden="true" />
        ) : (
          <Link2 className="h-4 w-4" aria-hidden="true" />
        )}
        {status === "copied" ? "Link copiado!" : "Copiar link"}
      </button>
      <span
        role="status"
        aria-live="polite"
        className="max-w-[220px] font-body text-body-sm text-light-on-surface-variant"
      >
        {status === "error"
          ? "Não foi possível copiar. Copie o endereço da barra do navegador."
          : ""}
      </span>
    </div>
  );
}
