"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Info } from "lucide-react";
import { FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { apiFetch, ApiException } from "@/lib/api";

export default function RecuperarSenhaPage() {
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await apiFetch("/api/v1/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiException && err.error.errors) {
        const first = Object.values(err.error.errors).flat()[0];
        setError(first ?? "Verifique o e-mail informado.");
      } else {
        // Sempre mostra sucesso (não enumera contas — SECURITY.md 3.4)
        setSent(true);
      }
    } finally {
      setIsSubmitting(false);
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
          <header className="flex flex-col gap-1.5">
            <h1 className="font-headline text-headline-md text-navy-900">
              Recuperar senha
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Informe o e-mail da sua conta. Enviaremos um link válido por 30
              minutos para criar uma nova senha.
            </p>
          </header>

          {sent ? (
            <div className="flex flex-col gap-4">
              <p className="font-body text-body-md text-light-on-surface">
                Se o e-mail existir em nossa base, você receberá um link de
                recuperação em alguns minutos.
              </p>
              <Link
                href="/entrar"
                className="font-label text-label-md text-bridge-700 hover:underline"
              >
                Voltar para o login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <FormField
                label="E-mail cadastrado"
                type="email"
                placeholder="voce@empresa.com.br"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                icon={<Mail className="h-4 w-4" />}
              />
              {error && (
                <p role="alert" className="font-body text-body-sm text-danger">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? "Enviando..." : "Enviar link de redefinição"}
              </Button>
            </form>
          )}

          <div className="flex items-start gap-2.5 rounded border border-light-outline-variant bg-light-surface-container-low p-3.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-bridge-700" aria-hidden="true" />
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Se você usa verificação em duas etapas (MFA), o código TOTP
              continuará sendo solicitado após redefinir a senha.
            </p>
          </div>
        </section>
      </main>

      <footer className="text-center font-body text-body-sm text-light-on-surface-variant">
        <span>
          Sessão protegida com criptografia e verificação em duas etapas ·{" "}
          <Link href="/legal/privacidade" className="underline hover:text-light-on-surface">
            Privacidade (LGPD)
          </Link>
        </span>
      </footer>
    </div>
  );
}