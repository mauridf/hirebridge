"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail } from "lucide-react";
import { AuthLayout } from "@/components/layout/auth-layout";
import { FormField } from "@/components/auth/form-field";
import { PasswordField } from "@/components/auth/password-field";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { ApiException } from "@/lib/api";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/app";
  const { login } = useAuth();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
            const result = await login(email, password);
        if (result.requiresMfa) {
          router.push(
            `/2fa?userId=${result.challengeId}&email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`
          );
          return;
        }
        router.push(next);
    } catch (err) {
      if (err instanceof ApiException) {
        setError(err.error.detail ?? "E-mail ou senha inválidos.");
      } else {
        setError("Não foi possível entrar. Tente novamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Entrar na sua conta"
      description="Acesse seu painel de candidato, empresa ou administração."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        <FormField
          label="E-mail"
          type="email"
          placeholder="voce@empresa.com.br"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          icon={<Mail className="h-4 w-4" />}
        />
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface">Senha</span>
            <Link
              href="/recuperar-senha"
              className="font-label text-label-sm text-bridge-700 hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>
          <PasswordField
            label=""
            placeholder="••••••••••"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && (
          <p role="alert" className="font-body text-body-sm text-danger">
            {error}
          </p>
        )}

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Entrando..." : "Entrar"}
        </Button>
      </form>

      <div className="flex flex-col gap-3 border-t border-light-outline-variant pt-4 text-center">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Ainda não tem conta no HireBridge?
        </p>
        <div className="grid grid-cols-2 gap-gutter-sm">
          <Link
            href="/cadastro/candidato"
            className="inline-flex items-center justify-center rounded border border-light-outline bg-light-surface px-3 py-2 font-label text-label-md text-light-on-surface transition-colors duration-state-change hover:bg-light-surface-container"
          >
            Sou candidato
          </Link>
          <Link
            href="/cadastro/empresa"
            className="inline-flex items-center justify-center rounded border border-light-outline bg-light-surface px-3 py-2 font-label text-label-md text-light-on-surface transition-colors duration-state-change hover:bg-light-surface-container"
          >
            Sou empresa
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={null}>
      <LoginForm />
    </React.Suspense>
  );
}