"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { AuthLayout } from "@/components/layout/auth-layout";
import { FormField } from "@/components/auth/form-field";
import { PasswordField } from "@/components/auth/password-field";
import { Stepper } from "@/components/auth/stepper";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { apiFetch, ApiException } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import type { RegisterCandidateResponse } from "@/lib/auth-types";

const STEPS = [
  { label: "Conta" },
  { label: "Perfil mínimo" },
  { label: "Preferências" },
];

export default function CadastroCandidatoPage() {
  const router = useRouter();
  const { setSession } = useAuth();

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [acceptTerms, setAcceptTerms] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!acceptTerms) {
      setError("É necessário aceitar os Termos de Uso e a Política de Privacidade.");
      return;
    }
    if (password.length < 10) {
      setError("A senha deve ter no mínimo 10 caracteres.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await apiFetch<RegisterCandidateResponse>(
        "/api/v1/auth/register/candidate",
        {
          method: "POST",
          body: JSON.stringify({
            fullName,
            email,
            password,
            phoneE164: phone || null,
            acceptTerms: true,
            acceptPrivacy: true,
            marketingOptIn: false,
          }),
        }
      );

      // Sessão imediata (API retorna access token no cadastro)
      setSession(result.accessToken, {
        id: result.userId,
        fullName,
        email: result.email,
        isSuperAdmin: false,
      });

      router.push(`/verificar-email?email=${encodeURIComponent(result.email)}`);
    } catch (err) {
      if (err instanceof ApiException) {
        if (err.error.code === "EMAIL_ALREADY_EXISTS") {
          setError("Este e-mail já está cadastrado. Tente entrar.");
        } else if (err.error.errors) {
          const first = Object.values(err.error.errors).flat()[0];
          setError(first ?? "Verifique os dados informados.");
        } else {
          setError(err.error.detail ?? "Não foi possível criar a conta.");
        }
      } else {
        setError("Não foi possível criar a conta. Tente novamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Criar conta de candidato"
      description="Crie seu perfil e encontre vagas compatíveis com você."
    >
      <Stepper steps={STEPS} current={0} />

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        <FormField
          label="Nome completo"
          placeholder="Ex.: Ana Paula Souza"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <FormField
          label="E-mail"
          type="email"
          placeholder="ana@email.com"
          inputMode="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <FormField
          label="Telefone (WhatsApp)"
          type="tel"
          placeholder="(11) 99999-0000"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <PasswordField
          label="Senha (mínimo 10 caracteres)"
          placeholder="••••••••••"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="flex items-start gap-2.5 pt-1">
          <Checkbox
            id="terms"
            className="mt-0.5"
            checked={acceptTerms}
            onCheckedChange={(v) => setAcceptTerms(v === true)}
          />
          <Label
            htmlFor="terms"
            className="block min-w-0 flex-1 font-normal"
          >
            <span className="block font-body text-body-sm leading-5 text-light-on-surface-variant">
              Li e aceito os{" "}
              <Link href="/legal/termos" className="text-navy-900 underline">
                Termos de Uso
              </Link>{" "}
              e a{" "}
              <Link href="/legal/privacidade" className="text-navy-900 underline">
                Política de Privacidade (LGPD)
              </Link>
              . Nada é compartilhado sem o seu consentimento.
            </span>
          </Label>
        </div>

        {error && (
          <p role="alert" className="font-body text-body-sm text-danger">
            {error}
          </p>
        )}

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Criando conta..." : "Continuar para perfil"}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
    </AuthLayout>
  );
}