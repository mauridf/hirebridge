"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { listCompanyInterviews, type InterviewItem } from "@/lib/company-api";

function weekRange(base: Date) {
  const start = new Date(base);
  const day = start.getDay();
  const diff = start.getDate() - day + (day === 0 ? -6 : 1);
  start.setDate(diff);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function groupByDay(items: InterviewItem[], start: Date) {
  const days: { date: Date; items: InterviewItem[] }[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const itemsForDay = items.filter((it) => {
      const dt = new Date(it.scheduledAt);
      return dt.getFullYear() === d.getFullYear() && dt.getMonth() === d.getMonth() && dt.getDate() === d.getDate();
    });
    days.push({ date: d, items: itemsForDay });
  }
  return days;
}

export default function EntrevistasEmpresaPage() {
  const params = useParams<{ companyId: string }>();
  const [items, setItems] = React.useState<InterviewItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [view, setView] = React.useState<"week" | "list">("week");

  const { start, end } = React.useMemo(() => weekRange(new Date()), []);

  React.useEffect(() => {
    (async () => {
      try {
        const list = await listCompanyInterviews(params.companyId, start.toISOString(), end.toISOString());
        setItems(list);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [params.companyId, start, end]);

  const days = groupByDay(items, start);
  const today = new Date();
  const todayItems = items.filter((it) => {
    const dt = new Date(it.scheduledAt);
    return dt.getFullYear() === today.getFullYear() && dt.getMonth() === today.getMonth() && dt.getDate() === today.getDate();
  });

  return (
    <CompanyLayout title="Entrevistas">
      <div className="flex flex-col gap-gutter-lg">
        {/* KPIs */}
        <section className="grid grid-cols-1 items-stretch gap-gutter-md md:grid-cols-3">
          <article className="flex flex-col gap-1.5 rounded-md border border-light-outline-variant bg-light-surface p-5">
            <span className="font-label text-label-md text-light-on-surface-variant">Entrevistas hoje</span>
            <p className="font-headline text-headline-lg tabular-nums text-navy-900">{todayItems.length}</p>
          </article>
          <article className="flex flex-col gap-1.5 rounded-md border border-light-outline-variant bg-light-surface p-5">
            <span className="font-label text-label-md text-light-on-surface-variant">Agendadas na semana</span>
            <p className="font-headline text-headline-lg tabular-nums text-navy-900">{items.length}</p>
          </article>
          <article className="flex flex-col gap-1.5 rounded-md border border-light-outline-variant bg-light-surface p-5">
            <span className="font-label text-label-md text-light-on-surface-variant">Scorecards pendentes</span>
            <p className="font-headline text-headline-lg tabular-nums text-navy-900">
              {items.filter((i) => i.status === "completed").length}
            </p>
          </article>
        </section>

        {/* Filtros + ação */}
        <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-md">
          <div className="inline-flex rounded border border-light-outline bg-light-surface-container p-0.5">
            <button type="button" onClick={() => setView("week")} className={`rounded px-3 py-1.5 font-label text-label-sm ${view === "week" ? "bg-navy-900 text-dark-on-surface" : "text-light-on-surface-variant"}`}>Semana</button>
            <button type="button" onClick={() => setView("list")} className={`rounded px-3 py-1.5 font-label text-label-sm ${view === "list" ? "bg-navy-900 text-dark-on-surface" : "text-light-on-surface-variant"}`}>Lista</button>
          </div>
          <Link href={`/empresa/${params.companyId}/vagas`} className="inline-flex items-center gap-1.5 rounded bg-navy-900 px-4 py-2 font-label text-label-md text-dark-on-surface hover:bg-navy-700">
            <CalendarPlus className="h-4 w-4" /> Agendar entrevista
          </Link>
        </section>

        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando agenda...</p>
        ) : view === "week" ? (
          <section className="grid grid-cols-1 divide-y divide-light-outline-variant overflow-hidden rounded-md border border-light-outline-variant bg-light-surface md:grid-cols-7 md:divide-x md:divide-y-0">
            {days.map((d) => {
              const isToday = d.date.toDateString() === today.toDateString();
              return (
                <div key={d.date.toISOString()} className={`flex flex-col gap-2.5 p-3 ${isToday ? "bg-light-primary-container/25" : ""}`}>
                  <div className={`flex items-center justify-between border-b pb-2 ${isToday ? "border-bridge-500" : "border-light-outline-variant"}`}>
                    <span className={`font-label text-label-sm ${isToday ? "text-bridge-700" : "text-light-on-surface-variant"}`}>
                      {d.date.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }).toUpperCase()}
                    </span>
                    <span className={`font-label text-label-sm tabular-nums ${isToday ? "text-bridge-700" : "text-light-on-surface-variant"}`}>{d.items.length}</span>
                  </div>
                  {d.items.map((it) => (
                    <Link key={it.id} href={`/empresa/${params.companyId}/entrevistas/${it.id}`} className={`flex flex-col gap-1 rounded border p-2.5 ${isToday ? "border-bridge-500 bg-light-primary-container" : "border-light-outline-variant bg-light-surface-container"}`}>
                      <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                        {new Date(it.scheduledAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · {it.status}
                      </span>
                      <p className="font-label text-label-sm text-navy-900">{it.title}</p>
                    </Link>
                  ))}
                </div>
              );
            })}
          </section>
        ) : (
          <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container">
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Horário</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Entrevista</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {items.map((it) => (
                  <tr key={it.id}>
                    <td className="px-4 py-3.5 font-mono text-mono-md tabular-nums text-navy-900">
                      {new Date(it.scheduledAt).toLocaleString("pt-BR")}
                    </td>
                    <td className="px-4 py-3.5 font-label text-label-md text-navy-900">{it.title}</td>
                    <td className="px-4 py-3.5">
                      <span className="rounded bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">{it.status}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link href={`/empresa/${params.companyId}/entrevistas/${it.id}`} className="rounded bg-light-primary px-3 py-1.5 font-label text-label-sm text-light-on-primary hover:bg-bridge-600">
                        Abrir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </CompanyLayout>
  );
}