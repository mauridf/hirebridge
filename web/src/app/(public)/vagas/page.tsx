"use client";

import * as React from "react";
import Link from "next/link";
import { Search, MapPin } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { searchPublicJobs, formatSalary, type PublicJobsResponse } from "@/lib/public-api";

export default function BuscarVagasPage() {
  const [q, setQ] = React.useState("");
  const [city, setCity] = React.useState("");
  const [workModel, setWorkModel] = React.useState<string>("");
  const [contractType, setContractType] = React.useState<string>("");
  const [sort, setSort] = React.useState("recent");
  const [data, setData] = React.useState<PublicJobsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;

    async function fetchJobs() {
      try {
        const res = await searchPublicJobs({ q, city, workModel, contractType, sort, page: 1, pageSize: 20 });
        if (cancelled) return;
        setData(res);
        setError(null);
      } catch {
        if (cancelled) return;
        setError("Não foi possível carregar as vagas. Tente novamente.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchJobs();
    return () => {
      cancelled = true;
    };
  }, [q, city, workModel, contractType, sort, reloadKey]);

  const reload = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex w-full max-w-300 flex-col gap-gutter-lg px-gutter-lg py-gutter-xl">
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <h1 className="font-headline text-headline-md text-navy-900">Encontre vagas compatíveis com você</h1>
          <form onSubmit={(e) => { e.preventDefault(); reload(); }} className="grid grid-cols-1 gap-gutter-sm md:grid-cols-12">
            <div className="relative flex items-center md:col-span-6">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-light-on-surface-variant" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cargo, skill ou empresa (ex.: Backend .NET)" className="pl-10" />
            </div>
            <div className="relative flex items-center md:col-span-4">
              <MapPin className="pointer-events-none absolute left-3 h-4 w-4 text-light-on-surface-variant" />
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Cidade, UF ou Remoto" className="pl-10" />
            </div>
            <div className="md:col-span-2">
              <button type="submit" className={buttonVariants({ className: "h-full w-full" })}>Buscar</button>
            </div>
          </form>
        </section>

        <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
          <aside className="flex flex-col gap-5 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-navy-900">Filtros</h2>
              <button type="button" onClick={() => { setLoading(true); setQ(""); setCity(""); setWorkModel(""); setContractType(""); }} className="font-label text-label-sm text-bridge-700 hover:underline">Limpar</button>
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-label text-label-md text-light-on-surface">Modelo de trabalho</legend>
              {[["remote", "Remoto"], ["hybrid", "Híbrido"], ["onsite", "Presencial"]].map(([v, l]) => (
                <label key={v} className="flex items-center gap-2 font-body text-body-md text-light-on-surface-variant">
                  <Checkbox checked={workModel === v} onCheckedChange={(c) => { setLoading(true); setWorkModel(c === true ? v : ""); }} />
                  <span>{l}</span>
                </label>
              ))}
            </fieldset>
            <fieldset className="flex flex-col gap-2 border-t border-light-outline-variant pt-3">
              <legend className="mb-1 font-label text-label-md text-light-on-surface">Tipo de contrato</legend>
              {[["clt", "CLT"], ["pj", "PJ"], ["internship", "Estágio"]].map(([v, l]) => (
                <label key={v} className="flex items-center gap-2 font-body text-body-md text-light-on-surface-variant">
                  <Checkbox checked={contractType === v} onCheckedChange={(c) => { setLoading(true); setContractType(c === true ? v : ""); }} />
                  <span>{l}</span>
                </label>
              ))}
            </fieldset>
          </aside>

          <section className="flex flex-col gap-gutter-md lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-body text-body-md tabular-nums text-light-on-surface-variant">
                Mostrando <strong className="text-navy-900">{data?.total ?? 0} vagas</strong> encontradas
              </p>
              <Select
                value={sort}
                onValueChange={(value) => {
                  if (!value) return;
                  setLoading(true);
                  setSort(value);
                }}
              >
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Mais recentes</SelectItem>
                  <SelectItem value="salary">Maior salário</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {loading && <p className="font-body text-body-sm text-light-on-surface-variant">Carregando vagas...</p>}
            {error && <p role="alert" className="font-body text-body-sm text-danger">{error}</p>}
            {!loading && !error && data && data.items.length === 0 && (
              <p className="font-body text-body-sm text-light-on-surface-variant">Nenhuma vaga encontrada com esses filtros.</p>
            )}

            <div className="flex flex-col gap-3">
              {data?.items.map((job) => (
                <article key={job.id} className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-6 transition-colors hover:border-bridge-500">
                  <div className="flex flex-col gap-1">
                    <h3 className="font-title text-title-lg text-navy-900">{job.title}</h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {job.companyName} · {job.workModel} · {job.city ?? "Brasil"}{job.state ? `, ${job.state}` : ""} · {job.contractType}
                    </p>
                    <p className="mt-1 font-label text-label-md tabular-nums text-bridge-700">
                      {formatSalary(job.salaryMinCents, job.salaryMaxCents, job.salaryVisible)}
                    </p>
                  </div>
                  <Link href={`/vagas/${job.slug}`} className={buttonVariants({ size: "sm" })}>Ver vaga</Link>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}