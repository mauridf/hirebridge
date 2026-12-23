"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Video } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  getInterview,
  completeInterview,
  submitInterviewFeedback,
  type InterviewDetail,
} from "@/lib/company-api";

export default function EntrevistaDetalhePage() {
  const params = useParams<{ companyId: string; interviewId: string }>();
  const router = useRouter();
  const [interview, setInterview] = React.useState<InterviewDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [criteria, setCriteria] = React.useState<{ name: string; score: number; comment: string }[]>([
    { name: "Arquitetura e domínio", score: 4, comment: "" },
    { name: "Comunicação e trabalho em equipe", score: 4, comment: "" },
  ]);
  const [recommendation, setRecommendation] = React.useState("advance");
  const [notes, setNotes] = React.useState("");

  React.useEffect(() => {
    (async () => {
      try {
        const it = await getInterview(params.interviewId);
        setInterview(it);
      } catch {
        toast.error("Entrevista não encontrada.");
        router.push(`/empresa/${params.companyId}/entrevistas`);
      } finally {
        setLoading(false);
      }
    })();
  }, [params.interviewId, params.companyId, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const scorecard = criteria.map((c) => ({ criterion: c.name, score: c.score, comment: c.comment }));
      await submitInterviewFeedback(params.interviewId, {
        scorecardJson: JSON.stringify(scorecard),
        recommendation,
        notes,
      });
      await completeInterview(params.interviewId);
      toast.success("Scorecard salvo.");
      router.push(`/empresa/${params.companyId}/entrevistas`);
    } catch {
      toast.error("Não foi possível salvar o scorecard.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !interview) {
    return <p className="p-gutter-xl font-body text-body-sm text-light-on-surface-variant">Carregando entrevista...</p>;
  }

  return (
    <CompanyLayout title="Entrevista">
      <div className="flex flex-col gap-gutter-lg">
        {/* Breadcrumb */}
        <div className="flex items-center gap-3">
          <Link href={`/empresa/${params.companyId}/entrevistas`} className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
            <ArrowLeft className="h-4 w-4" /> Agenda
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h2 className="font-headline text-title-lg text-navy-900">{interview.title}</h2>
          <span className="rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container">
            {new Date(interview.scheduledAt).toLocaleDateString("pt-BR")} · {new Date(interview.scheduledAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>

        <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
          {/* Scorecard */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl lg:col-span-8">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-4">
              <div>
                <h3 className="font-headline text-headline-md text-navy-900">Scorecard da entrevista</h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">Avaliação interna — nunca visível para o candidato.</p>
              </div>
            </header>

            <div className="flex flex-col gap-5">
              {criteria.map((c, i) => (
                <div key={i} className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface-container-low p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-title text-title-md text-light-on-surface">{c.name}</span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} type="button" onClick={() => setCriteria(criteria.map((x, idx) => idx === i ? { ...x, score: n } : x))}
                          className={`h-7 w-7 rounded-full font-label text-label-sm ${c.score >= n ? "bg-bridge-500 text-light-on-primary" : "bg-light-surface-container text-light-on-surface-variant"}`}>
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Textarea value={c.comment} onChange={(e) => setCriteria(criteria.map((x, idx) => idx === i ? { ...x, comment: e.target.value } : x))} rows={2} placeholder="Comentário sobre o critério..." />
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-label text-label-md text-light-on-surface">Recomendação final</span>
              <div className="grid grid-cols-3 gap-gutter-sm">
                {[
                  { value: "advance", label: "Avançar" },
                  { value: "hold", label: "Reter" },
                  { value: "reject", label: "Rejeitar" },
                ].map((r) => (
                  <label key={r.value} className={`flex cursor-pointer items-center justify-center gap-2 rounded border-2 p-3 ${recommendation === r.value ? "border-bridge-500 bg-light-primary-container/40" : "border-light-outline bg-light-surface"}`}>
                    <input type="radio" name="rec" checked={recommendation === r.value} onChange={() => setRecommendation(r.value)} className="text-bridge-500" />
                    <span className="font-label text-label-md text-navy-900">{r.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Notas gerais da entrevista..." />

            <footer className="flex items-center justify-end border-t border-light-outline-variant pt-4">
              <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar avaliação"}</Button>
            </footer>
          </form>

          {/* Detalhes da agenda */}
          <aside className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-4">
            <h3 className="font-headline text-headline-sm text-navy-900">Detalhes da agenda</h3>
            <div className="flex flex-col gap-3 font-body text-body-md text-light-on-surface-variant">
              <div className="flex items-center gap-2.5">
                <span className="text-bridge-700">🕒</span>
                <span>{new Date(interview.scheduledAt).toLocaleString("pt-BR")} · {interview.durationMin} min</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="text-bridge-700">🎥</span>
                <span>{interview.modality === "remote" ? "Remota" : interview.modality}</span>
              </div>
              {interview.meetingUrl && (
                <a href={interview.meetingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-label text-label-md text-bridge-700 hover:underline">
                  <Video className="h-4 w-4" /> Abrir sala da entrevista
                </a>
              )}
            </div>
          </aside>
        </div>
      </div>
    </CompanyLayout>
  );
}