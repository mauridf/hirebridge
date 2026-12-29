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

const STEPS = [
  { label: "Conta" },
  { label: "Empresa" },
  { label: "Plano" },
  { label: "Vaga" },
];

export default function CadastroEmpresaPage() {
  const router = useRouter();
  const { setSession } = useAuth();

  const [ownerName, setOwnerName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [companyName, setCompanyName] = React.useState("");
  const [companySlug, setCompanySlug] = React.useState("");
  const [cnpj, setCnpj] = React.useState("");
  const [phone, setPhone] = React.useState("");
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

    setIsSubmitting(true);
    try {
      const result = await apiFetch<{
        userId: string;
        email: string;
        companyId: string;
        companySlug: string;
        accessToken: string;
        expiresIn: number;
      }>("/api/v1/auth/register/company", {
        method: "POST",
        body: JSON.stringify({
          ownerName,
          email,
          password,
          companyName,
          companySlug: companySlug || undefined,
          cnpj: cnpj || undefined,
          phone: phone || undefined,
          acceptTerms: true,
          acceptPrivacy: true,
        }),
      });

      setSession(result.accessToken, {
        id: result.userId,
        fullName: ownerName,
        email: result.email,
        isSuperAdmin: false,
      });

      router.push(`/empresa/${result.companyId}/inicio`);
    } catch (err) {
      if (err instanceof ApiException) {
        if (err.error.code === "COMPANY_SLUG_TAKEN") {
          setError("Este slug de empresa já está em uso. Escolha outro.");
        } else if (err.error.code === "CNPJ_ALREADY_EXISTS") {
          setError("Este CNPJ já está cadastrado.");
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

  function slugify(value: string) {
    return value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  return (
    <AuthLayout
      title="Dados da empresa"
      description="Publique sua primeira vaga em menos de 10 minutos."
    >
      <Stepper steps={STEPS} current={1} />

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        <FormField
          label="Nome do responsável"
          placeholder="Ex.: Renata Lima"
          required
          value={ownerName}
          onChange={(e) => setOwnerName(e.target.value)}
        />
        <FormField
          label="E-mail corporativo"
          type="email"
          placeholder="renata@empresa.com.br"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordField
          label="Senha (mínimo 10 caracteres)"
          placeholder="••••••••••"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <FormField
          label="Nome da empresa"
          placeholder="Ex.: Acme Tecnologia"
          required
          value={companyName}
          onChange={(e) => {
            setCompanyName(e.target.value);
            if (!companySlug) setCompanySlug(slugify(e.target.value));
          }}
        />
        <FormField
          label="Slug público"
          placeholder="acme-tecnologia"
          hint={`Sua landing page ficará em /empresas/${companySlug || "seu-slug"}`}
          value={companySlug}
          onChange={(e) => setCompanySlug(slugify(e.target.value))}
        />
        <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
          <FormField
            label="CNPJ (opcional)"
            placeholder="12.345.678/0001-90"
            value={cnpj}
            onChange={(e) => setCnpj(e.target.value)}
          />
          <FormField
            label="Telefone (opcional)"
            placeholder="(11) 3333-4444"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="flex items-start gap-2.5 pt-1">
          <Checkbox
            id="terms-company"
            className="mt-0.5"
            checked={acceptTerms}
            onCheckedChange={(v) => setAcceptTerms(v === true)}
          />
          <Label
            htmlFor="terms-company"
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
              .
            </span>
          </Label>
        </div>

        {error && (
          <p role="alert" className="font-body text-body-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-light-outline-variant pt-4">
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Voltar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Criando..." : "Criar empresa e iniciar trial"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}