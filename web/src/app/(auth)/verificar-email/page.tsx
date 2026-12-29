"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, MailOpen, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiException, apiFetch } from "@/lib/api";

function VerificarEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const [resent, setResent] = React.useState(false);
  const [isSending, setIsSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleResend() {
    setError(null);
    if (!email) {
      setError("Informe o e-mail utilizado no cadastro para reenviar a confirmação.");
      return;
    }
    setIsSending(true);
    try {
      await apiFetch("/api/v1/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setResent(true);
    } catch (err) {
      if (err instanceof ApiException) {
        setError(err.error.detail ?? "Não foi possível reenviar o e-mail.");
      } else {
        setError("Não foi possível reenviar o e-mail. Tente novamente.");
      }
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-light-surface-container-low p-gutter-lg">
      <header className="mx-auto flex w-full max-w-300 items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
        >
          <svg width="32" height="24" viewBox="0 0 32 24" fill="none" aria-hidden="true">
            <path d="M3 20C3 10.611 8.82 3 16 3C23.18 3 29 10.611 29 20" stroke="#00A6A6" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M9 20C9 14.477 12.134 10 16 10C19.866 10 23 14.477 23 20" stroke="#0B1B33" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <span className="font-headline text-headline-sm text-navy-900">
            HireBridge
          </span>
        </Link>
        <Link
          href="/entrar"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para entrar</span>
        </Link>
      </header>

      <main className="mx-auto my-gutter-xl w-full max-w-md">
        <section className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-md bg-light-primary-container text-light-on-primary-container">
            <MailOpen className="h-6 w-6" aria-hidden="true" />
          </div>

          <header className="flex flex-col gap-2">
            <span className="self-start rounded bg-warning-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">
              Aguardando confirmação
            </span>
            <h1 className="font-headline text-headline-md text-navy-900">
              Confirme seu endereço de e-mail
            </h1>
            <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
              Enviamos um link de ativação para{" "}
              <strong className="text-navy-900">
                {email || "seu e-mail"}
              </strong>
              . Clique no link da mensagem para liberar o acesso completo à sua conta.
            </p>
          </header>

          <div className="flex items-start gap-2.5 rounded bg-light-surface-container p-3.5">
            <Info className="h-4 w-4 shrink-0 text-bridge-700" aria-hidden="true" />
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Não encontrou? Verifique a caixa de spam ou promoções. O link expira em 24 horas.
            </p>
          </div>

          {error && (
            <p role="alert" className="font-body text-body-sm text-danger">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-gutter-sm">
            <Button
              type="button"
              className="w-full"
              onClick={handleResend}
              disabled={resent || isSending}
            >
              {resent ? (
                <>
                  <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  E-mail reenviado
                </>
              ) : isSending ? (
                "Reenviando..."
              ) : (
                "Reenviar e-mail de confirmação"
              )}
            </Button>
            <Link
              href="/cadastro/candidato"
              className="w-full rounded border border-light-outline bg-light-surface px-4 py-2.5 text-center font-label text-label-md text-navy-900 transition-colors duration-state-change hover:bg-light-surface-container"
            >
              Alterar endereço de e-mail
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-300 text-center">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          HireBridge · Recrutamento com transparência
        </p>
      </footer>
    </div>
  );
}

export default function VerificarEmailPage() {
  return (
    <React.Suspense fallback={null}>
      <VerificarEmailContent />
    </React.Suspense>
  );
}
