"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Check, Copy, Globe, Trash2 } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiException } from "@/lib/api";
import {
  getCompanyPage,
  setCompanyPageDomain,
  removeCompanyPageDomain,
  type CompanyPageDetail,
} from "@/lib/company-api";

function normalizeDomain(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\.$/, "");
}

export default function DominioProprioPage() {
  const params = useParams<{ companyId: string }>();
  const [page, setPage] = React.useState<CompanyPageDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [domain, setDomain] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);
  const [notFound, setNotFound] = React.useState(false);

  const reload = React.useCallback(async () => {
    try {
      const p = await getCompanyPage(params.companyId);
      setPage(p);
      setDomain(p.customDomain ?? "");
      setNotFound(false);
    } catch (err) {
      if (err instanceof ApiException && err.error.status === 404) {
        setNotFound(true);
        setPage(null);
      } else {
        toast.error("Não foi possível carregar a landing page.");
      }
    } finally {
      setLoading(false);
    }
  }, [params.companyId]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const p = await getCompanyPage(params.companyId);
        if (!active) return;
        setPage(p);
        setDomain(p.customDomain ?? "");
        setNotFound(false);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiException && err.error.status === 404) {
          setNotFound(true);
          setPage(null);
        } else {
          toast.error("Não foi possível carregar a landing page.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.companyId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const clean = normalizeDomain(domain);
    if (!clean || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(clean)) {
      toast.error("Informe um domínio válido, ex.: carreiras.suaempresa.com.br");
      return;
    }
    setSaving(true);
    try {
      await setCompanyPageDomain(params.companyId, clean);
      toast.success("Domínio salvo. Configure o DNS conforme as instruções.");
      await reload();
    } catch (err) {
      toast.error(
        err instanceof ApiException && err.error.detail
          ? err.error.detail
          : "Não foi possível salvar o domínio."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    if (!window.confirm("Remover o domínio próprio da landing page?")) return;
    setRemoving(true);
    try {
      await removeCompanyPageDomain(params.companyId);
      toast.success("Domínio removido.");
      await reload();
    } catch {
      toast.error("Não foi possível remover o domínio.");
    } finally {
      setRemoving(false);
    }
  }

  function copy(text: string) {
    navigator.clipboard.writeText(text).then(
      () => toast.success("Copiado."),
      () => toast.error("Não foi possível copiar.")
    );
  }

  const currentDomain = page?.customDomain?.trim() ?? "";
  const cnameTarget = "landing.hirebridge.com.br";

  return (
    <CompanyLayout title="Domínio próprio">
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-gutter-lg">
        <div className="flex items-center gap-3">
          <Link
            href={`/empresa/${params.companyId}/landing`}
            className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
          >
            <ArrowLeft className="h-4 w-4" /> Landing page
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h2 className="font-headline text-title-lg text-navy-900">Domínio próprio</h2>
        </div>

        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
        ) : notFound ? (
          <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-navy-900">Landing page ainda não criada</h3>
            <p className="mt-2 font-body text-body-md text-light-on-surface-variant">
              Crie e salve sua landing page no editor antes de configurar um domínio próprio.
            </p>
            <Link
              href={`/empresa/${params.companyId}/landing/editor`}
              className="mt-4 inline-flex rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600"
            >
              Abrir editor da landing page
            </Link>
          </section>
        ) : (
          <>
            <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-headline text-headline-sm text-navy-900">Status do domínio</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Aponte o DNS do seu domínio para a HireBridge e publique a landing page.
                  </p>
                </div>
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                    currentDomain
                      ? "bg-success-bg text-light-on-surface"
                      : "bg-light-surface-container text-light-on-surface-variant"
                  }`}
                >
                  {currentDomain ? "Domínio configurado" : "Nenhum domínio configurado"}
                </span>
              </div>

              {currentDomain && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4">
                  <div className="flex items-center gap-3">
                    <Globe className="h-5 w-5 text-bridge-700" aria-hidden="true" />
                    <div>
                      <p className="font-label text-label-lg text-navy-900">{currentDomain}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        https://{currentDomain}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRemove}
                    disabled={removing}
                  >
                    <Trash2 className="h-4 w-4" /> {removing ? "Removendo..." : "Remover domínio"}
                  </Button>
                </div>
              )}

              <form onSubmit={handleSave} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="custom-domain">Domínio personalizado</Label>
                  <Input
                    id="custom-domain"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="carreiras.suaempresa.com.br"
                    disabled={saving}
                  />
                </div>
                <Button type="submit" disabled={saving}>
                  {saving ? "Salvando..." : currentDomain ? "Atualizar domínio" : "Salvar domínio"}
                </Button>
              </form>
            </section>

            <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div>
                <h3 className="font-headline text-headline-sm text-navy-900">Instruções de DNS</h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No painel do provedor de DNS do seu domínio, crie o registro abaixo apontando para a HireBridge.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="flex flex-col gap-2 rounded border border-light-outline-variant p-4">
                  <span className="font-label text-label-md text-navy-900">Registro CNAME (recomendado)</span>
                  <dl className="flex flex-col gap-1.5 font-body text-body-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-light-on-surface-variant">Nome / Host</dt>
                      <dd className="font-mono text-mono-md text-light-on-surface">
                        {currentDomain ? currentDomain.split(".")[0] : "carreiras"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-light-on-surface-variant">Tipo</dt>
                      <dd className="font-mono text-mono-md text-light-on-surface">CNAME</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-light-on-surface-variant">Valor</dt>
                      <dd className="font-mono text-mono-md text-light-on-surface">{cnameTarget}</dd>
                    </div>
                  </dl>
                  <Button type="button" variant="outline" size="sm" className="mt-1 w-fit" onClick={() => copy(cnameTarget)}>
                    <Copy className="h-3.5 w-3.5" /> Copiar destino
                  </Button>
                </div>

                <div className="flex flex-col gap-2 rounded border border-light-outline-variant p-4">
                  <span className="font-label text-label-md text-navy-900">Registro A (apex domain)</span>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Para usar o domínio raiz (ex.: suaempresa.com.br), crie um registro A apontando para o IP
                    da HireBridge ou use um CNAME flattening/ALIAS no seu provedor.
                  </p>
                  <p className="font-mono text-mono-md text-light-on-surface">
                    Tipo: A · Nome: @ · Valor: fornecido pelo suporte após a validação
                  </p>
                </div>
              </div>

              <ul className="flex flex-col gap-1.5 rounded bg-light-surface-container-low p-4 font-body text-body-sm text-light-on-surface-variant">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-bridge-700" />
                  A propagação do DNS pode levar de minutos até 24 horas.
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-bridge-700" />
                  O certificado SSL é emitido automaticamente após a propagação.
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-bridge-700" />
                  Publique a landing page em Landing page → Editor para que o domínio passe a responder.
                </li>
              </ul>
            </section>
          </>
        )}
      </div>
    </CompanyLayout>
  );
}
