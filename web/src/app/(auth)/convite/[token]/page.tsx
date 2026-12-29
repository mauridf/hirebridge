"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormField } from "@/components/auth/form-field";
import { PasswordField } from "@/components/auth/password-field";
import { Button } from "@/components/ui/button";
import { apiFetch, ApiException } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";

export default function AceitarConvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const { setSession } = useAuth();

  const [fullName, setFullName] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 10) {
      setError("A senha deve ter no mínimo 10 caracteres.");
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await apiFetch<{
        userId: string;
        email: string;
        companyId: string;
        accessToken: string;
        expiresIn: number;
      }>(`/api/v1/auth/accept-invitation`, {
        method: "POST",
        body: JSON.stringify({ token: params.token, fullName, password }),
      });
      setSession(result.accessToken, {
        id: result.userId,
        fullName,
        email: result.email,
        isSuperAdmin: false,
      });
      router.push(`/empresa/${result.companyId}/inicio`);
    } catch (err) {
      if (err instanceof ApiException) {
        setError(err.error.detail ?? "Convite inválido ou expirado.");
      } else {
        setError("Não foi possível aceitar o convite.");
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
          className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
        >
          Já tenho conta
        </Link>
      </header>

      <main className="mx-auto my-gutter-xl w-full max-w-md">
        <section className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl shadow-sm">
          <header className="flex flex-col gap-2">
            <span className="inline-flex w-fit rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container">
              Convite para equipe
            </span>
            <h1 className="font-headline text-headline-md text-navy-900">
              Aceitar convite
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Defina seu nome e senha para entrar na equipe.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <FormField
              label="Seu nome completo"
              placeholder="Marina Duarte"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <PasswordField
              label="Crie sua senha"
              placeholder="Mínimo de 10 caracteres"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && (
              <p role="alert" className="font-body text-body-sm text-danger">
                {error}
              </p>
            )}
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Aceitando..." : "Aceitar convite e entrar"}
            </Button>
          </form>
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