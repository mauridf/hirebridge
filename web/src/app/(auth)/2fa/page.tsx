"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/components/providers/auth-provider";
import { ApiException } from "@/lib/api";

function MfaContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const userId = searchParams.get("userId") ?? "";
  const next = searchParams.get("next") ?? "/app";
  const email = searchParams.get("email") ?? "";
  const { verifyMfa } = useAuth();

  const [digits, setDigits] = React.useState<string[]>(Array(6).fill(""));
  const [trustBrowser, setTrustBrowser] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [secondsLeft, setSecondsLeft] = React.useState(30);
  const inputsRef = React.useRef<Array<HTMLInputElement | null>>([]);

  // Contador regressivo do código TOTP (janela de 30s)
  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 30 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  function handleDigitChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    setDigits((prev) => {
      const copy = [...prev];
      copy[index] = digit;
      return copy;
    });
    if (digit && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length) {
      e.preventDefault();
      const nextDigits = Array(6)
        .fill("")
        .map((_, i) => pasted[i] ?? "");
      setDigits(nextDigits);
      inputsRef.current[Math.min(pasted.length, 5)]?.focus();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const code = digits.join("");
    if (code.length !== 6) {
      setError("Digite os 6 dígitos do código.");
      return;
    }
    setIsSubmitting(true);
    try {
      await verifyMfa(userId, code);
      router.push(next);
    } catch (err) {
      if (err instanceof ApiException) {
        setError(err.error.detail ?? "Código inválido.");
      } else {
        setError("Não foi possível verificar o código.");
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
          <span>Trocar de conta</span>
        </Link>
      </header>

      <main className="mx-auto my-gutter-xl w-full max-w-md">
        <section className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl shadow-sm">
          <header className="flex flex-col gap-1.5">
            <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-light-primary-container text-light-on-primary-container">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-headline text-headline-md text-navy-900">
              Verificação em duas etapas
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Digite o código de 6 dígitos exibido no seu aplicativo autenticador
              {email ? (
                <>
                  {" "}
                  para <strong className="text-navy-900">{email}</strong>.
                </>
              ) : (
                "."
              )}
            </p>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-2">
              <Label className="font-label text-label-md text-light-on-surface">
                Código TOTP (6 dígitos)
              </Label>
              <div className="grid grid-cols-6 gap-2">
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      inputsRef.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    aria-label={`Dígito ${index + 1}`}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={handlePaste}
                    className="h-12 rounded border border-light-outline bg-light-surface text-center font-mono text-headline-sm tabular-nums text-navy-900 focus:border-bridge-500 focus:ring-2 focus:ring-bridge-500/20 focus:outline-none"
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="trust-browser"
                checked={trustBrowser}
                onCheckedChange={(v) => setTrustBrowser(v === true)}
              />
              <Label
                htmlFor="trust-browser"
                className="font-body text-body-sm font-normal text-light-on-surface-variant"
              >
                Confiar neste navegador por 14 dias
              </Label>
            </div>

            {error && (
              <p role="alert" className="font-body text-body-sm text-danger">
                {error}
              </p>
            )}

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Verificando..." : "Verificar e entrar"}
            </Button>
          </form>

          <div className="flex items-center justify-between border-t border-light-outline-variant pt-3">
            <Link
              href="/recuperar-senha"
              className="font-label text-label-sm text-bridge-700 hover:underline"
            >
              Usar código de recuperação
            </Link>
            <span
              className="font-mono text-mono-md tabular-nums text-light-on-surface-variant"
              aria-live="polite"
            >
              Expira em {secondsLeft}s
            </span>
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

export default function MfaPage() {
  return (
    <React.Suspense fallback={null}>
      <MfaContent />
    </React.Suspense>
  );
}