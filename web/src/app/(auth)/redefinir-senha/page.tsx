"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Lock, LockKeyhole, CheckCircle2 } from "lucide-react";
import { PasswordField } from "@/components/auth/password-field";
import { Button } from "@/components/ui/button";
import { apiFetch, ApiException } from "@/lib/api";

function RedefinirSenhaContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const email = searchParams.get("email") ?? "";

  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const hasMinLength = password.length >= 10;
  const hasUpperAndNumber = /[A-Z]/.test(password) && /\d/.test(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!hasMinLength) {
      setError("A senha deve ter no mínimo 10 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As senhas não coincidem.");
      return;
    }
    setIsSubmitting(true);
    try {
      await apiFetch("/api/v1/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, newPassword: password }),
      });
      router.push("/entrar?reset=success");
    } catch (err) {
      if (err instanceof ApiException) {
        setError(err.error.detail ?? "Token inválido ou expirado.");
      } else {
        setError("Não foi possível redefinir a senha.");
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
              Criar nova senha
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Defina uma senha forte para sua conta
              {email ? (
                <>
                  {" "}
                  <strong className="text-navy-900">{email}</strong>.
                </>
              ) : (
                "."
              )}
            </p>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <PasswordField
              label="Nova senha"
              placeholder="Mínimo de 10 caracteres"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              icon={<Lock className="h-4 w-4" />}
            />
            <PasswordField
              label="Confirmar nova senha"
              placeholder="Repita a nova senha"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              icon={<LockKeyhole className="h-4 w-4" />}
            />

            <ul className="flex flex-col gap-1.5 rounded bg-light-surface-container p-3.5">
              <li className="flex items-center gap-2 font-body text-body-sm text-light-on-surface">
                <CheckCircle2
                  className={
                    hasMinLength
                      ? "h-4 w-4 text-bridge-700"
                      : "h-4 w-4 text-light-on-surface-variant"
                  }
                  aria-hidden="true"
                />
                <span>Pelo menos 10 caracteres</span>
              </li>
              <li className="flex items-center gap-2 font-body text-body-sm text-light-on-surface">
                <CheckCircle2
                  className={
                    hasUpperAndNumber
                      ? "h-4 w-4 text-bridge-700"
                      : "h-4 w-4 text-light-on-surface-variant"
                  }
                  aria-hidden="true"
                />
                <span>Uma letra maiúscula e um número</span>
              </li>
            </ul>

            {error && (
              <p role="alert" className="font-body text-body-sm text-danger">
                {error}
              </p>
            )}

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Salvando..." : "Salvar nova senha"}
            </Button>
          </form>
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

export default function RedefinirSenhaPage() {
  return (
    <React.Suspense fallback={null}>
      <RedefinirSenhaContent />
    </React.Suspense>
  );
}