"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, FileText, Info, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiException } from "@/lib/api";
import {
  getProfile,
  getMe,
  createResume,
  type CandidateProfile,
} from "@/lib/candidate-api";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ACCEPTED_EXTENSIONS = [".pdf", ".docx"];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildContentFromProfile(
  profile: CandidateProfile,
  header: { fullName: string; email?: string; phone?: string }
): string {
  return JSON.stringify({
    header: {
      fullName: header.fullName,
      headline: profile.headline ?? "",
      email: header.email ?? "",
      phone: header.phone ?? "",
      city: profile.city ?? "",
      state: profile.state ?? "",
      linkedinUrl: profile.linkedinUrl ?? "",
      githubUrl: profile.githubUrl ?? "",
      portfolioUrl: profile.portfolioUrl ?? "",
    },
    summary: profile.summary ?? "",
    experiences: profile.experiences,
    education: profile.education,
    skills: profile.skills,
    languages: profile.languages,
    certifications: profile.certifications,
    projects: profile.projects,
  });
}

export default function ImportarCurriculoPage() {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [fullName, setFullName] = React.useState("");
  const [accountEmail, setAccountEmail] = React.useState("");
  const [accountPhone, setAccountPhone] = React.useState("");
  const [loadingProfile, setLoadingProfile] = React.useState(true);
  const [profileError, setProfileError] = React.useState<string | null>(null);

  const [file, setFile] = React.useState<File | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  async function loadProfile() {
    setLoadingProfile(true);
    setProfileError(null);
    const [profileResult, meResult] = await Promise.allSettled([getProfile(), getMe()]);
    if (meResult.status === "fulfilled") {
      setFullName(meResult.value.fullName);
      setAccountEmail(meResult.value.email ?? "");
      setAccountPhone(meResult.value.phoneE164 ?? "");
    }
    if (profileResult.status === "fulfilled") {
      setProfile(profileResult.value);
    } else {
      setProfile(null);
      setProfileError(
        "Não foi possível carregar seu perfil. Complete seus dados em Meu perfil antes de criar um currículo a partir dele."
      );
    }
    setLoadingProfile(false);
  }

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProfile();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFileError(null);
    const selected = e.target.files?.[0] ?? null;
    if (!selected) {
      setFile(null);
      return;
    }
    const lower = selected.name.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setFile(null);
      setFileError("Formato não aceito. Envie um arquivo PDF ou DOCX.");
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);
      setFileError(`Arquivo muito grande (${formatBytes(selected.size)}). O limite é de 5 MB.`);
      return;
    }
    if (selected.size === 0) {
      setFile(null);
      setFileError("O arquivo selecionado está vazio.");
      return;
    }
    setFile(selected);
  }

  function clearFile() {
    setFile(null);
    setFileError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleCreateFromProfile() {
    if (!profile) {
      setProfileError(
        "Não foi possível carregar seu perfil. Complete seus dados em Meu perfil antes de criar um currículo a partir dele."
      );
      toast.error("Perfil indisponível para gerar o currículo.");
      return;
    }
    setSaving(true);
    try {
      const baseName = file ? file.name.replace(/\.(pdf|docx)$/i, "") : "Currículo do meu perfil";
      const id = await createResume({
        name: baseName,
        template: "classic",
        contentJson: buildContentFromProfile(profile, {
          fullName,
          email: accountEmail,
          phone: accountPhone,
        }),
      });
      toast.success("Currículo criado a partir do seu perfil.");
      router.push(`/app/curriculos/${id}/editor`);
    } catch (err) {
      const detail = err instanceof ApiException ? err.error.detail ?? err.error.title : null;
      toast.error(detail ?? "Não foi possível criar o currículo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center gap-3">
        <Link
          href="/app/curriculos"
          className="inline-flex h-9 w-9 items-center justify-center rounded border border-light-outline text-light-on-surface hover:bg-light-surface-container"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h2 className="font-headline text-headline-sm text-navy-900">Importar currículo (PDF ou DOCX)</h2>
      </div>

      <section className="flex items-start gap-3 rounded-md border border-info bg-info-bg/40 p-gutter-lg">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-light-on-surface" />
        <div className="flex flex-col gap-1">
          <h3 className="font-title text-title-md text-navy-900">Extração automática ainda não disponível</h3>
          <p className="font-body text-body-md text-light-on-surface">
            Nesta versão não conseguimos ler automaticamente o conteúdo de arquivos PDF ou DOCX. Você pode
            selecionar seu arquivo para conferir o formato e o tamanho, mas o currículo será criado a partir dos
            dados do seu perfil HireBridge — depois você pode ajustar título e resumo no editor.
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div>
          <h3 className="font-headline text-headline-sm text-navy-900">1. Envio do arquivo (opcional)</h3>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Aceitamos PDF ou DOCX com até 5 MB. O arquivo fica apenas como referência do nome do currículo.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border-2 border-dashed border-bridge-500 bg-light-surface-container-low p-6">
          {file ? (
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-light-primary-container text-light-on-primary-container">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono text-mono-md text-navy-900">{file.name}</p>
                <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                  {formatBytes(file.size)} · arquivo validado localmente (não enviado)
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-light-surface-container text-light-on-surface-variant">
                <UploadCloud className="h-5 w-5" />
              </div>
              <div>
                <p className="font-body text-body-md text-light-on-surface">Nenhum arquivo selecionado</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">PDF ou DOCX, até 5 MB</p>
              </div>
            </div>
          )}
          <div className="flex items-center gap-2">
            {file && (
              <Button type="button" variant="ghost" size="sm" onClick={clearFile} aria-label="Remover arquivo selecionado">
                <X className="h-4 w-4" /> Remover
              </Button>
            )}
            <label className="cursor-pointer rounded border border-light-outline bg-light-surface px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container">
              <UploadCloud className="mr-1 inline h-4 w-4" />
              {file ? "Trocar arquivo" : "Selecionar arquivo"}
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                onChange={handleFileChange}
              />
            </label>
          </div>
        </div>
        {fileError && (
          <p role="alert" className="font-body text-body-sm text-danger">
            {fileError}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            disabled
            title="Extração automática de PDF/DOCX disponível em breve"
          >
            Extrair dados do arquivo (em breve)
          </Button>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {file
              ? "A extração automática deste arquivo ainda não está disponível nesta versão."
              : "Selecione um arquivo para validar o formato."}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div>
          <h3 className="font-headline text-headline-sm text-navy-900">2. Criar currículo a partir do meu perfil</h3>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Geramos um currículo com os dados do seu perfil HireBridge (título, resumo, experiências, formação,
            skills, idiomas e certificações). Você poderá revisar e editar tudo no editor antes de baixar.
          </p>
        </div>

        {loadingProfile && (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando seu perfil...</p>
        )}

        {!loadingProfile && profileError && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded border border-danger bg-danger-bg/20 p-3">
            <p className="font-body text-body-sm text-light-on-surface">{profileError}</p>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => void loadProfile()}>
                Tentar novamente
              </Button>
              <Link href="/app/perfil" className="font-label text-label-md text-bridge-700 hover:underline">
                Ir para Meu perfil
              </Link>
            </div>
          </div>
        )}

        {!loadingProfile && profile && (
          <p className="rounded border border-light-outline-variant bg-light-surface-container-low p-3 font-body text-body-sm text-light-on-surface-variant">
            Perfil <strong className="text-light-on-surface">{profile.completeness}% completo</strong> ·{" "}
            {profile.experiences.length} experiência{profile.experiences.length === 1 ? "" : "s"} ·{" "}
            {profile.education.length} formação{profile.education.length === 1 ? "" : "ões"} ·{" "}
            {profile.skills.length} skill{profile.skills.length === 1 ? "" : "s"}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Link
            href="/app/curriculos"
            className="rounded border border-light-outline bg-light-surface px-4 py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container"
          >
            Cancelar
          </Link>
          <Button type="button" onClick={handleCreateFromProfile} disabled={saving || loadingProfile || !profile}>
            {saving ? "Criando currículo..." : "Criar currículo a partir do meu perfil"}
          </Button>
        </div>
      </section>
    </div>
  );
}
