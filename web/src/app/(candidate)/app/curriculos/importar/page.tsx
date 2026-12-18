"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, UploadCloud, FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const BLOCKS = [
  { id: "contact", title: "Resumo profissional e contato", badge: "100% reconhecido", badgeClass: "bg-light-primary-container text-light-on-primary-container", detail: "Ana Paula Souza · São Paulo, SP · github.com/anasouza-dev" },
  { id: "experience", title: "Experiências profissionais (3 cargos)", badge: "NuvemPay, Studio Vértice, FinTech Brasil", badgeClass: "bg-success-bg text-light-on-surface", detail: "Datas, empresas e descrições de entregas preservadas." },
  { id: "education", title: "Formação e certificações (4 itens)", badge: "USP, FIAP, AZ-204, AWS", badgeClass: "bg-success-bg text-light-on-surface", detail: "Inclui anos de conclusão e códigos de credencial." },
  { id: "skills", title: "Skills e idiomas (9 itens)", badge: "2 novas skills detectadas", badgeClass: "bg-info-bg text-light-on-surface", detail: "C#, .NET 8, SQL Server, RabbitMQ, Docker, Redis, OpenTelemetry, Inglês C1." },
];

export default function ImportarCurriculoPage() {
  const router = useRouter();
  const [fileName, setFileName] = React.useState("Ana_Souza_Backend_DotNet_2026.pdf");
  const [selected, setSelected] = React.useState<string[]>(BLOCKS.map((b) => b.id));
  const [saving, setSaving] = React.useState(false);

  function toggle(id: string) {
    setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      toast.success("Arquivo carregado. Extração simulada concluída.");
    }
  }

  async function handleConfirm() {
    setSaving(true);
    try {
      // O backend de importação (parse PDF/DOCX) será implementado na E12/E17.
      toast.success("Importação confirmada. Os dados serão mesclados ao seu perfil.");
      router.push("/app/curriculos");
    } catch {
      toast.error("Não foi possível confirmar a importação.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center gap-3">
        <Link href="/app/curriculos" className="inline-flex h-9 w-9 items-center justify-center rounded border border-light-outline text-light-on-surface hover:bg-light-surface-container" aria-label="Voltar">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h2 className="font-headline text-headline-sm text-navy-900">Importar currículo (PDF ou DOCX)</h2>
      </div>

      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-headline text-headline-sm text-navy-900">1. Envio do arquivo</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">Aceitamos PDF ou DOCX com até 5 MB. Os dados extraídos ficam disponíveis para revisão antes de salvar.</p>
          </div>
          <span className="rounded-full bg-success-bg px-3 py-1 font-label text-label-sm text-light-on-surface">Leitura concluída</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border-2 border-dashed border-bridge-500 bg-light-surface-container-low p-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-light-primary-container text-light-on-primary-container">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-mono-md text-navy-900">{fileName}</p>
              <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">412 KB · 2 páginas · Extraído em 2,1s</p>
            </div>
          </div>
          <label className="cursor-pointer rounded border border-light-outline bg-light-surface px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container">
            <UploadCloud className="mr-1 inline h-4 w-4" /> Trocar arquivo
            <input type="file" accept=".pdf,.docx" className="hidden" onChange={handleFile} />
          </label>
        </div>
      </section>

      <form onSubmit={(e) => { e.preventDefault(); handleConfirm(); }} className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div>
          <h3 className="font-headline text-headline-sm text-navy-900">2. Revise os blocos extraídos</h3>
          <p className="font-body text-body-md text-light-on-surface-variant">Marque quais seções deseja importar para o seu perfil e criar uma nova versão de currículo.</p>
        </div>

        <div className="flex flex-col gap-3">
          {BLOCKS.map((b) => (
            <label key={b.id} className="flex cursor-pointer items-start gap-3 rounded border border-light-outline-variant p-4 hover:bg-light-surface-container-low">
              <input
                type="checkbox"
                checked={selected.includes(b.id)}
                onChange={() => toggle(b.id)}
                className="mt-0.5 rounded border-light-outline text-bridge-700"
              />
              <div className="flex flex-1 flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-navy-900">{b.title}</span>
                  <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${b.badgeClass}`}>{b.badge}</span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">{b.detail}</p>
              </div>
            </label>
          ))}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href="/app/curriculos" className="rounded border border-light-outline bg-light-surface px-4 py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container">
            Cancelar
          </Link>
          <Button type="submit" disabled={saving || selected.length === 0}>
            {saving ? "Importando..." : "Confirmar importação"}
          </Button>
        </div>
      </form>
    </div>
  );
}