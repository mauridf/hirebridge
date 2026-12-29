"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  LifeBuoy,
  Mail,
  Send,
  ShieldCheck,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SUPPORT_EMAIL = "suporte@hirebridge.com.br";

const ASSUNTO_OPTIONS = [
  "Dúvida comercial / Plano Enterprise",
  "Suporte técnico (Candidato ou Empresa)",
  "Privacidade e LGPD (DPO)",
  "Parcerias e Imprensa",
] as const;

type FieldName = "nome" | "email" | "empresa" | "assunto" | "mensagem" | "consent";

interface FormValues {
  nome: string;
  email: string;
  empresa: string;
  assunto: string;
  mensagem: string;
  consent: boolean;
}

type FormErrors = Partial<Record<FieldName, string>>;

interface PreparedMessage {
  mailto: string;
  plainText: string;
}

const FIELD_IDS: Record<FieldName, string> = {
  nome: "contato-nome",
  email: "contato-email",
  empresa: "contato-empresa",
  assunto: "contato-assunto",
  mensagem: "contato-mensagem",
  consent: "contato-consent",
};

const FIELD_ORDER: FieldName[] = ["nome", "email", "empresa", "assunto", "mensagem", "consent"];

const INITIAL_VALUES: FormValues = {
  nome: "",
  email: "",
  empresa: "",
  assunto: "",
  mensagem: "",
  consent: false,
};

function validateField(field: FieldName, values: FormValues): string | undefined {
  switch (field) {
    case "nome": {
      const value = values.nome.trim();
      if (!value) return "Informe seu nome completo.";
      if (value.length < 2) return "Informe pelo menos 2 caracteres.";
      return undefined;
    }
    case "email": {
      const value = values.email.trim();
      if (!value) return "Informe seu e-mail.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Informe um e-mail válido (ex.: voce@empresa.com.br).";
      return undefined;
    }
    case "empresa":
      return undefined;
    case "assunto":
      return values.assunto ? undefined : "Selecione um assunto.";
    case "mensagem": {
      const value = values.mensagem.trim();
      if (!value) return "Escreva sua mensagem.";
      if (value.length < 10) return "Escreva uma mensagem com pelo menos 10 caracteres.";
      return undefined;
    }
    case "consent":
      return values.consent
        ? undefined
        : "É necessário concordar com o tratamento dos dados para enviar sua mensagem.";
    default:
      return undefined;
  }
}

function validateAll(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  for (const field of FIELD_ORDER) {
    const message = validateField(field, values);
    if (message) errors[field] = message;
  }
  return errors;
}

function fieldClassName(hasError: boolean, extra?: string): string {
  return cn(
    "w-full rounded border bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500",
    hasError ? "border-danger" : "border-light-outline focus:border-bridge-500",
    extra
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="font-body text-body-sm text-danger">
      {message}
    </p>
  );
}

export function ContatoClient() {
  const [values, setValues] = React.useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [submitAttempted, setSubmitAttempted] = React.useState(false);
  const [prepared, setPrepared] = React.useState<PreparedMessage | null>(null);
  const [copyStatus, setCopyStatus] = React.useState<"idle" | "copied" | "error">("idle");
  const preparedRef = React.useRef<HTMLTextAreaElement>(null);
  const preparedHeadingRef = React.useRef<HTMLHeadingElement>(null);

  React.useEffect(() => {
    if (prepared) {
      preparedHeadingRef.current?.focus();
    }
  }, [prepared]);

  const updateField = <K extends FieldName>(field: K, value: FormValues[K]) => {
    const next = { ...values, [field]: value };
    setValues(next);
    // Se o campo já estava com erro (ou o formulário já foi enviado), revalida em tempo real.
    if (submitAttempted || errors[field]) {
      const message = validateField(field, next);
      setErrors((prev) => {
        const updated = { ...prev };
        if (message) updated[field] = message;
        else delete updated[field];
        return updated;
      });
    }
  };

  const handleBlur = (field: FieldName) => {
    if (field === "empresa") return;
    setErrors((prev) => {
      const message = validateField(field, values);
      const updated = { ...prev };
      if (message) updated[field] = message;
      else delete updated[field];
      return updated;
    });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitAttempted(true);
    const nextErrors = validateAll(values);
    setErrors(nextErrors);

    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }

    const nome = values.nome.trim();
    const email = values.email.trim();
    const empresa = values.empresa.trim();
    const assunto = values.assunto;
    const mensagem = values.mensagem.trim();

    const subject = `[HireBridge] ${assunto} — ${nome}`;
    const bodyLines = [
      `Nome: ${nome}`,
      `E-mail: ${email}`,
      `Empresa: ${empresa || "Não informada"}`,
      `Assunto: ${assunto}`,
      "",
      "Mensagem:",
      mensagem,
    ];
    const body = bodyLines.join("\n");
    const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const plainText = `Para: ${SUPPORT_EMAIL}\nAssunto: ${subject}\n\n${body}`;

    setCopyStatus("idle");
    setPrepared({ mailto, plainText });
  };

  const copyPrepared = async () => {
    if (!prepared) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(prepared.plainText);
        setCopyStatus("copied");
        return;
      }
    } catch {
      // tenta o fallback abaixo
    }
    try {
      const el = preparedRef.current;
      if (!el) {
        setCopyStatus("error");
        return;
      }
      el.focus();
      el.select();
      el.setSelectionRange(0, el.value.length);
      const ok = document.execCommand("copy");
      setCopyStatus(ok ? "copied" : "error");
    } catch {
      setCopyStatus("error");
    }
  };

  const editMessage = () => {
    setPrepared(null);
    setCopyStatus("idle");
  };

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <>
      <section className="border-b border-light-outline-variant bg-light-surface-container-low py-gutter-xl">
        <div className="mx-auto flex max-w-300 flex-col gap-3 px-gutter-lg">
          <h1 className="text-balance font-display text-display-md text-navy-900">
            Fale com a equipe HireBridge
          </h1>
          <p className="max-w-2xl font-body text-body-lg text-light-on-surface-variant">
            Atendimento comercial para planos Enterprise, suporte técnico ou solicitações de
            privacidade ao nosso Encarregado de Dados (DPO).
          </p>
        </div>
      </section>

      <section className="bg-light-surface py-section">
        <div className="mx-auto grid max-w-300 grid-cols-1 items-start gap-gutter-xl px-gutter-lg lg:grid-cols-12">
          {/* Formulário de contato */}
          {prepared ? (
            <div className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7">
              <div className="flex items-start gap-3 rounded border border-success/30 bg-success-bg p-4">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-success"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-1">
                  <h2
                    ref={preparedHeadingRef}
                    tabIndex={-1}
                    className="rounded font-headline text-headline-sm text-navy-900 focus:outline-none"
                  >
                    Mensagem preparada para envio
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface">
                    Sua mensagem foi preparada para{" "}
                    <strong className="break-all">{SUPPORT_EMAIL}</strong>. O site ainda não
                    envia e-mails automaticamente: para concluir, abra seu aplicativo de
                    e-mail ou copie o texto abaixo e envie para{" "}
                    <strong className="break-all">{SUPPORT_EMAIL}</strong>.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contato-mensagem-preparada"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Mensagem preparada
                </label>
                <textarea
                  id="contato-mensagem-preparada"
                  ref={preparedRef}
                  readOnly
                  rows={9}
                  value={prepared.plainText}
                  aria-describedby="contato-copia-status"
                  className="w-full resize-y rounded border border-light-outline bg-light-surface-container-low px-3.5 py-2.5 font-mono text-mono-md text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={prepared.mailto}
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "h-11 gap-2 px-5 text-label-lg"
                  )}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Abrir no app de e-mail
                </a>
                <button
                  type="button"
                  onClick={copyPrepared}
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-light-outline bg-light-surface px-5 font-label text-label-lg text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  {copyStatus === "copied" ? (
                    <Check className="h-4 w-4 text-success" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                  {copyStatus === "copied" ? "Mensagem copiada!" : "Copiar mensagem"}
                </button>
                <button
                  type="button"
                  onClick={editMessage}
                  className="rounded px-2 py-1 font-label text-label-lg text-bridge-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Editar mensagem
                </button>
              </div>

              <p
                id="contato-copia-status"
                aria-live="polite"
                className={cn(
                  "font-body text-body-sm",
                  copyStatus === "error" ? "text-danger" : "text-light-on-surface-variant"
                )}
              >
                {copyStatus === "copied"
                  ? "Texto copiado para a área de transferência. Cole no seu e-mail e envie."
                  : copyStatus === "error"
                    ? "Não foi possível copiar automaticamente. Selecione o texto acima e copie manualmente."
                    : `Se preferir, escreva diretamente para ${SUPPORT_EMAIL}.`}
              </p>

              <p className="font-body text-body-sm text-light-on-surface-variant">
                Ao enviar o e-mail, seus dados serão tratados para responder ao seu contato,
                conforme a{" "}
                <Link
                  href="/legal/privacidade"
                  className="rounded font-label text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Política de Privacidade
                </Link>
                .
              </p>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={handleSubmit}
              aria-label="Formulário de contato"
              className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7"
            >
              <div>
                <h2 className="font-headline text-headline-sm text-navy-900">
                  Envie sua mensagem
                </h2>
                <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                  Campos marcados com <span aria-hidden="true">*</span>
                  <span className="sr-only">asterisco</span> são obrigatórios.
                </p>
              </div>

              {submitAttempted && hasErrors && (
                <p
                  role="alert"
                  className="rounded border border-danger/30 bg-danger-bg px-3.5 py-2.5 font-body text-body-sm text-navy-900"
                >
                  Revise os campos destacados antes de continuar.
                </p>
              )}

              <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={FIELD_IDS.nome}
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Nome completo <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id={FIELD_IDS.nome}
                    name="nome"
                    type="text"
                    autoComplete="name"
                    value={values.nome}
                    onChange={(event) => updateField("nome", event.target.value)}
                    onBlur={() => handleBlur("nome")}
                    placeholder="Seu nome"
                    aria-required="true"
                    aria-invalid={errors.nome ? true : undefined}
                    aria-describedby={errors.nome ? `${FIELD_IDS.nome}-erro` : undefined}
                    className={fieldClassName(Boolean(errors.nome))}
                  />
                  <FieldError id={`${FIELD_IDS.nome}-erro`} message={errors.nome} />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={FIELD_IDS.email}
                    className="font-label text-label-md text-light-on-surface"
                  >
                    E-mail <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id={FIELD_IDS.email}
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={(event) => updateField("email", event.target.value)}
                    onBlur={() => handleBlur("email")}
                    placeholder="voce@empresa.com.br"
                    aria-required="true"
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={errors.email ? `${FIELD_IDS.email}-erro` : undefined}
                    className={fieldClassName(Boolean(errors.email))}
                  />
                  <FieldError id={`${FIELD_IDS.email}-erro`} message={errors.email} />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={FIELD_IDS.empresa}
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Empresa <span className="font-body font-normal text-light-on-surface-variant">(opcional)</span>
                  </label>
                  <input
                    id={FIELD_IDS.empresa}
                    name="empresa"
                    type="text"
                    autoComplete="organization"
                    value={values.empresa}
                    onChange={(event) => updateField("empresa", event.target.value)}
                    placeholder="Nome da empresa"
                    className={fieldClassName(false)}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={FIELD_IDS.assunto}
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Assunto <span aria-hidden="true">*</span>
                  </label>
                  <select
                    id={FIELD_IDS.assunto}
                    name="assunto"
                    value={values.assunto}
                    onChange={(event) => updateField("assunto", event.target.value)}
                    onBlur={() => handleBlur("assunto")}
                    aria-required="true"
                    aria-invalid={errors.assunto ? true : undefined}
                    aria-describedby={errors.assunto ? `${FIELD_IDS.assunto}-erro` : undefined}
                    className={fieldClassName(Boolean(errors.assunto))}
                  >
                    <option value="" disabled>
                      Selecione um assunto
                    </option>
                    {ASSUNTO_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <FieldError id={`${FIELD_IDS.assunto}-erro`} message={errors.assunto} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={FIELD_IDS.mensagem}
                  className="font-label text-label-md text-light-on-surface"
                >
                  Mensagem <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id={FIELD_IDS.mensagem}
                  name="mensagem"
                  rows={5}
                  value={values.mensagem}
                  onChange={(event) => updateField("mensagem", event.target.value)}
                  onBlur={() => handleBlur("mensagem")}
                  placeholder="Conte como podemos ajudar..."
                  aria-required="true"
                  aria-invalid={errors.mensagem ? true : undefined}
                  aria-describedby={errors.mensagem ? `${FIELD_IDS.mensagem}-erro` : undefined}
                  className={fieldClassName(Boolean(errors.mensagem), "resize-y")}
                />
                <FieldError id={`${FIELD_IDS.mensagem}-erro`} message={errors.mensagem} />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-start gap-2.5">
                  <input
                    id={FIELD_IDS.consent}
                    name="consent"
                    type="checkbox"
                    checked={values.consent}
                    onChange={(event) => updateField("consent", event.target.checked)}
                    onBlur={() => handleBlur("consent")}
                    aria-required="true"
                    aria-invalid={errors.consent ? true : undefined}
                    aria-describedby={errors.consent ? `${FIELD_IDS.consent}-erro` : undefined}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-light-outline accent-bridge-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                  />
                  <label
                    htmlFor={FIELD_IDS.consent}
                    className="cursor-pointer font-body text-body-sm text-light-on-surface-variant"
                  >
                    Concordo com o tratamento destes dados para resposta ao meu contato,
                    conforme a{" "}
                    <Link
                      href="/legal/privacidade"
                      className="rounded font-label text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                    >
                      Política de Privacidade (LGPD)
                    </Link>
                    . <span aria-hidden="true">*</span>
                  </label>
                </div>
                <FieldError id={`${FIELD_IDS.consent}-erro`} message={errors.consent} />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Respondemos em até 1 dia útil em horário comercial.
                </p>
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-bridge-700 px-5 font-label text-label-lg text-white transition-colors hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Enviar mensagem
                </button>
              </div>
            </form>
          )}

          {/* Canais diretos */}
          <aside aria-label="Canais de atendimento" className="flex flex-col gap-gutter-md lg:col-span-5">
            <div className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-lg">
              <h2 className="font-headline text-headline-sm text-navy-900">Canais diretos</h2>

              <div className="flex items-start gap-3">
                <LifeBuoy className="mt-0.5 h-5 w-5 shrink-0 text-bridge-700" aria-hidden="true" />
                <div className="flex flex-col gap-0.5">
                  <p className="font-label text-label-lg text-navy-900">Suporte ao usuário</p>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="w-fit break-all rounded font-mono text-mono-md text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Seg. a Sex., 9h às 18h (BRT)
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-light-outline-variant pt-3">
                <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-bridge-700" aria-hidden="true" />
                <div className="flex flex-col gap-0.5">
                  <p className="font-label text-label-lg text-navy-900">Vendas &amp; Enterprise</p>
                  <a
                    href="mailto:comercial@hirebridge.com.br"
                    className="w-fit break-all rounded font-mono text-mono-md text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                  >
                    comercial@hirebridge.com.br
                  </a>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Demonstrações e contratos customizados
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-light-outline-variant pt-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-bridge-700" aria-hidden="true" />
                <div className="flex flex-col gap-0.5">
                  <p className="font-label text-label-lg text-navy-900">
                    Encarregado de Dados (DPO)
                  </p>
                  <a
                    href="mailto:dpo@hirebridge.com.br"
                    className="w-fit break-all rounded font-mono text-mono-md text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                  >
                    dpo@hirebridge.com.br
                  </a>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Sunkanmi Solutions Ltda · São Paulo, SP
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div className="flex items-center gap-2 text-bridge-700">
                <HelpCircle className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-headline text-headline-sm text-navy-900">
                  Dúvidas frequentes
                </h2>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Currículo ATS, pipeline, planos, cobrança via Asaas e LGPD: a maioria das
                respostas está na nossa Central de Ajuda.
              </p>
              <Link
                href="/ajuda"
                className="inline-flex w-fit items-center gap-1.5 rounded font-label text-label-lg text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              >
                Acessar a Central de Ajuda
                <Send className="h-4 w-4 rotate-45" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-lg">
              <h2 className="font-title text-title-md text-navy-900">Privacidade e LGPD</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Saiba como tratamos seus dados, por quanto tempo ficam armazenados e como
                exercer seus direitos como titular.
              </p>
              <div className="flex flex-wrap gap-x-gutter-md gap-y-1.5">
                <Link
                  href="/legal/privacidade"
                  className="rounded font-label text-label-md text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Política de Privacidade
                </Link>
                <Link
                  href="/legal/termos"
                  className="rounded font-label text-label-md text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Termos de Uso
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
