"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  RefreshCw,
  Search,
  SearchX,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import {
  formatContractType,
  formatLocation,
  formatSalary,
  formatWorkModel,
  searchPublicJobs,
  type PublicJobsResponse,
} from "@/lib/public-api";

const PAGE_SIZE = 20;

const WORK_MODELS: [string, string][] = [
  ["remote", "Remoto"],
  ["hybrid", "Híbrido"],
  ["onsite", "Presencial"],
];

const CONTRACT_TYPES: [string, string][] = [
  ["clt", "CLT"],
  ["pj", "PJ"],
  ["internship", "Estágio"],
];

const inputClass =
  "h-11 w-full rounded border border-light-outline bg-light-surface px-3.5 pl-10 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500";

function JobCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-6"
    >
      <div className="flex w-full max-w-md flex-col gap-2">
        <div className="h-5 w-2/3 animate-pulse rounded bg-light-surface-container" />
        <div className="h-4 w-full animate-pulse rounded bg-light-surface-container" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-light-surface-container" />
      </div>
      <div className="h-9 w-24 animate-pulse rounded-lg bg-light-surface-container" />
    </div>
  );
}

interface VagasClientProps {
  initialQuery: string;
  initialPage: number;
}

export function VagasClient({ initialQuery, initialPage }: VagasClientProps) {
  const [qInput, setQInput] = React.useState(initialQuery);
  const [cityInput, setCityInput] = React.useState("");
  const [appliedText, setAppliedText] = React.useState({
    q: initialQuery.trim(),
    city: "",
  });
  const appliedTextRef = React.useRef(appliedText);

  const [workModel, setWorkModel] = React.useState("");
  const [contractType, setContractType] = React.useState("");
  const [isPcd, setIsPcd] = React.useState(false);
  const [sort, setSort] = React.useState("recent");
  const [page, setPage] = React.useState(initialPage);

  const [lastData, setLastData] = React.useState<PublicJobsResponse | null>(null);
  const [response, setResponse] = React.useState<{
    key: string;
    data: PublicJobsResponse | null;
    error: string | null;
  } | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);

  const resultsRef = React.useRef<HTMLElement>(null);

  const requestKey = [
    appliedText.q,
    appliedText.city,
    workModel,
    contractType,
    isPcd ? "pcd" : "all",
    sort,
    page,
    reloadKey,
  ].join("|");

  const current = response && response.key === requestKey ? response : null;
  const loading = current === null;
  const error = current?.error ?? null;
  const data = current ? current.data : lastData;

  const applyText = React.useCallback((next: { q: string; city: string }) => {
    const prev = appliedTextRef.current;
    if (prev.q === next.q && prev.city === next.city) return false;
    appliedTextRef.current = next;
    setAppliedText(next);
    setPage(1);
    return true;
  }, []);

  // Aplica o texto digitado com um pequeno debounce para evitar uma busca por tecla.
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      applyText({ q: qInput.trim(), city: cityInput.trim() });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [qInput, cityInput, applyText]);

  React.useEffect(() => {
    let cancelled = false;
    const key = requestKey;

    searchPublicJobs({
      q: appliedText.q,
      city: appliedText.city,
      workModel,
      contractType,
      isPcd: isPcd ? true : undefined,
      sort,
      page,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        if (cancelled) return;
        setLastData(res);
        setResponse({ key, data: res, error: null });
      })
      .catch(() => {
        if (cancelled) return;
        setLastData(null);
        setResponse({
          key,
          data: null,
          error: "Não foi possível carregar as vagas. Tente novamente.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, appliedText.q, appliedText.city, workModel, contractType, isPcd, sort, page]);

  const reload = () => {
    setReloadKey((key) => key + 1);
  };

  const applySearchNow = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const changed = applyText({ q: qInput.trim(), city: cityInput.trim() });
    if (changed) return;
    if (page !== 1) {
      setPage(1);
    } else {
      reload();
    }
  };

  const clearFilters = () => {
    setQInput("");
    setCityInput("");
    setWorkModel("");
    setContractType("");
    setIsPcd(false);
    // Se o texto mudou, applyText já redefine a página para 1 e dispara nova busca.
    const textChanged = applyText({ q: "", city: "" });
    if (!textChanged) setPage(1);
  };

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    resultsRef.current?.scrollIntoView({ block: "start" });
  };

  const hasActiveFilters = Boolean(
    qInput.trim() ||
      cityInput.trim() ||
      appliedText.q ||
      appliedText.city ||
      workModel ||
      contractType ||
      isPcd
  );

  const totalPages = data?.totalPages ?? 0;
  const currentPage = data?.page ?? page;

  return (
    <div className="mx-auto flex w-full max-w-300 flex-col gap-gutter-lg px-gutter-lg py-gutter-xl">
      <section
        aria-labelledby="busca-vagas-titulo"
        className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
      >
        <h1
          id="busca-vagas-titulo"
          className="font-headline text-headline-md text-navy-900"
        >
          Encontre vagas compatíveis com você
        </h1>
        <form
          role="search"
          aria-label="Buscar vagas"
          action="/vagas"
          method="get"
          onSubmit={applySearchNow}
          className="grid grid-cols-1 gap-gutter-sm md:grid-cols-12"
        >
          <div className="relative flex items-center md:col-span-6">
            <label htmlFor="busca-q" className="sr-only">
              Cargo, competência ou empresa
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-light-on-surface-variant"
              aria-hidden="true"
            />
            <input
              id="busca-q"
              name="q"
              type="search"
              value={qInput}
              onChange={(event) => setQInput(event.target.value)}
              placeholder="Cargo, skill ou empresa (ex.: Backend .NET)"
              className={inputClass}
            />
          </div>
          <div className="relative flex items-center md:col-span-4">
            <label htmlFor="busca-cidade" className="sr-only">
              Cidade, UF ou Remoto
            </label>
            <MapPin
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-light-on-surface-variant"
              aria-hidden="true"
            />
            <input
              id="busca-cidade"
              name="city"
              type="text"
              value={cityInput}
              onChange={(event) => setCityInput(event.target.value)}
              placeholder="Cidade, UF ou Remoto"
              className={inputClass}
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className={cn(buttonVariants({ size: "lg" }), "h-11 w-full px-4 text-label-lg")}
            >
              Buscar
            </button>
          </div>
        </form>
      </section>

      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
        {/* Filtros */}
        <aside
          aria-label="Filtros de vagas"
          className="flex flex-col gap-5 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:sticky lg:top-24 lg:col-span-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md text-navy-900">Filtros</h2>
            <button
              type="button"
              onClick={clearFilters}
              className="rounded font-label text-label-sm text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            >
              Limpar filtros
            </button>
          </div>

          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-1 font-label text-label-md text-light-on-surface">
              Modelo de trabalho
            </legend>
            {WORK_MODELS.map(([value, label]) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-2.5 font-body text-body-md text-light-on-surface-variant"
              >
                <Checkbox
                  checked={workModel === value}
                  onCheckedChange={(checked) => {
                    setWorkModel(checked === true ? value : "");
                    setPage(1);
                  }}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <fieldset className="flex flex-col gap-2.5 border-t border-light-outline-variant pt-4">
            <legend className="mb-1 font-label text-label-md text-light-on-surface">
              Tipo de contrato
            </legend>
            {CONTRACT_TYPES.map(([value, label]) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-2.5 font-body text-body-md text-light-on-surface-variant"
              >
                <Checkbox
                  checked={contractType === value}
                  onCheckedChange={(checked) => {
                    setContractType(checked === true ? value : "");
                    setPage(1);
                  }}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <fieldset className="flex flex-col gap-2 border-t border-light-outline-variant pt-4">
            <legend className="mb-1 font-label text-label-md text-light-on-surface">
              Inclusão
            </legend>
            <label className="flex cursor-pointer items-center gap-2.5 font-body text-body-md text-light-on-surface-variant">
              <Checkbox
                checked={isPcd}
                onCheckedChange={(checked) => {
                  setIsPcd(checked === true);
                  setPage(1);
                }}
              />
              <span>Vagas afirmativas / PcD</span>
            </label>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Exibe apenas vagas exclusivas ou afirmativas para pessoas com deficiência.
            </p>
          </fieldset>

          {hasActiveFilters && (
            <p className="border-t border-light-outline-variant pt-3 font-body text-body-sm text-light-on-surface-variant">
              Filtros ativos. Use “Limpar filtros” para ver todas as vagas.
            </p>
          )}
        </aside>

        {/* Resultados */}
        <section
          ref={resultsRef}
          aria-label="Resultados de vagas"
          className="flex scroll-mt-24 flex-col gap-gutter-md lg:col-span-9"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              aria-live="polite"
              className="font-body text-body-md tabular-nums text-light-on-surface-variant"
            >
              {data ? (
                <>
                  Mostrando{" "}
                  <strong className="text-navy-900">
                    {data.total} {data.total === 1 ? "vaga" : "vagas"}
                  </strong>{" "}
                  {data.total === 1 ? "encontrada" : "encontradas"}
                  {totalPages > 1 ? ` · página ${currentPage} de ${totalPages}` : ""}
                </>
              ) : loading ? (
                "Buscando vagas..."
              ) : (
                "Resultados indisponíveis no momento"
              )}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {loading && data && (
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Atualizando resultados...
                </span>
              )}
              <select
                aria-label="Ordenar resultados"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                }}
                className="h-10 rounded border border-light-outline bg-light-surface px-3 font-body text-body-sm text-light-on-surface focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              >
                <option value="recent">Mais recentes</option>
                <option value="salary">Maior salário</option>
              </select>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger-bg px-4 py-3"
            >
              <p className="font-body text-body-sm text-navy-900">{error}</p>
              <button
                type="button"
                onClick={reload}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-light-outline bg-light-surface px-3.5 font-label text-label-sm text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Tentar novamente
              </button>
            </div>
          )}

          {loading && !data && !error && (
            <div role="status" aria-live="polite" className="flex flex-col gap-3">
              <span className="sr-only">Carregando vagas...</span>
              {[0, 1, 2].map((index) => (
                <JobCardSkeleton key={index} />
              ))}
            </div>
          )}

          {!loading && !error && data && data.items.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-md border border-light-outline-variant bg-light-surface px-6 py-10 text-center">
              <SearchX className="h-8 w-8 text-bridge-700" aria-hidden="true" />
              <p className="font-title text-title-md text-navy-900">
                Nenhuma vaga encontrada com esses filtros.
              </p>
              <p className="max-w-md font-body text-body-md text-light-on-surface-variant">
                Tente remover algum filtro, ampliar a busca ou criar um perfil gratuito para
                receber recomendações de vagas compatíveis.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {page > 1 && (
                  <button
                    type="button"
                    onClick={() => goToPage(1)}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "h-10 px-4"
                    )}
                  >
                    Ir para a página 1
                  </button>
                )}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "h-10 px-4"
                    )}
                  >
                    Limpar filtros
                  </button>
                )}
                <Link
                  href="/cadastro/candidato"
                  className={cn(buttonVariants({ size: "lg" }), "h-10 px-4")}
                >
                  Criar perfil gratuito
                </Link>
              </div>
            </div>
          )}

          {data && data.items.length > 0 && (
            <div
              aria-busy={loading}
              className={cn(
                "flex flex-col gap-3 transition-opacity",
                loading && "opacity-60"
              )}
            >
              {data.items.map((job) => (
                <article
                  key={job.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-6 transition-colors hover:border-bridge-500"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <h3 className="font-title text-title-lg text-navy-900">
                      <Link
                        href={`/vagas/${job.slug}`}
                        className="rounded hover:text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                      >
                        {job.title}
                      </Link>
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {job.companySlug ? (
                        <Link
                          href={`/empresas/${job.companySlug}`}
                          className="rounded hover:text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                        >
                          {job.companyName}
                        </Link>
                      ) : (
                        job.companyName
                      )}{" "}
                      · {formatWorkModel(job.workModel)} ·{" "}
                      {formatLocation(job.city, job.state)} ·{" "}
                      {formatContractType(job.contractType)}
                    </p>
                    <p className="mt-1 font-label text-label-md tabular-nums text-bridge-700">
                      {formatSalary(job.salaryMinCents, job.salaryMaxCents, job.salaryVisible)}
                    </p>
                  </div>
                  <Link
                    href={`/vagas/${job.slug}`}
                    className={cn(
                      buttonVariants({ size: "sm" }),
                      "h-9 px-4 text-label-md"
                    )}
                  >
                    Ver vaga
                  </Link>
                </article>
              ))}
            </div>
          )}

          {!error && data && data.totalPages > 1 && (
            <nav
              aria-label="Paginação de vagas"
              className="flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant pt-gutter-md"
            >
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => goToPage(Math.max(1, page - 1))}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "h-10 gap-1.5 px-4 text-label-md"
                )}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Página anterior
              </button>
              <span
                aria-current="page"
                className="font-body text-body-sm tabular-nums text-light-on-surface-variant"
              >
                Página {currentPage} de {data.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= data.totalPages || loading}
                onClick={() => goToPage(Math.min(data.totalPages, page + 1))}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "h-10 gap-1.5 px-4 text-label-md"
                )}
              >
                Próxima página
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
