import { API_URL, apiFetch } from "./api";

/* =============================================================================
   Empresas (landing page pública — P04)
   ============================================================================= */

export interface PublicCompanyBenefit {
  name?: string;
  title?: string;
  description?: string;
}

export type PublicBenefit = string | PublicCompanyBenefit;

export interface PublicCompanyPage {
  company: {
    id: string;
    name: string;
    slug: string;
    logoUrl?: string | null;
    about?: string | null;
    segment?: string | null;
    size?: string | null;
    website?: string | null;
    city?: string | null;
    state?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  };
  page: {
    headline?: string | null;
    subheadline?: string | null;
    about?: string | null;
    culture?: string | null;
    benefitsJson: string;
    sectionsJson: string;
    themeJson: string;
    seoJson: string;
    benefits?: PublicBenefit[] | null;
  };
  benefits?: PublicBenefit[] | null;
  jobs: PublicJobCard[];
}

export interface PublicJobCard {
  id: string;
  title: string;
  slug: string;
  workModel: string;
  contractType: string;
  city?: string | null;
  state?: string | null;
  salaryMinCents?: number | null;
  salaryMaxCents?: number | null;
  salaryVisible: boolean;
  publishedAt?: string | null;
}

/* =============================================================================
   Vagas (busca, detalhe e similares — P02, P03 e P12)
   ============================================================================= */

export interface PublicJobSummary {
  id: string;
  title: string;
  slug: string;
  companyName: string;
  companySlug: string;
  companyLogoUrl?: string | null;
  workModel: string;
  contractType: string;
  city?: string | null;
  state?: string | null;
  salaryMinCents?: number | null;
  salaryMaxCents?: number | null;
  salaryVisible: boolean;
  publishedAt?: string | null;
}

export interface PublicJobDetail {
  id: string;
  title: string;
  slug: string;
  description: string;
  responsibilities?: string | null;
  requirements?: string | null;
  niceToHave?: string | null;
  workModel: string;
  workPeriod: string;
  contractType: string;
  seniority: string;
  educationLevel: string;
  salaryMinCents?: number | null;
  salaryMaxCents?: number | null;
  salaryVisible: boolean;
  isPcd: boolean;
  city?: string | null;
  state?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  publishedAt?: string | null;
  expiresAt?: string | null;
  company: {
    id: string;
    name: string;
    slug: string;
    logoUrl?: string | null;
    about?: string | null;
    city?: string | null;
    state?: string | null;
  };
  benefits: { name: string; description?: string | null }[];
  skills: { skillId: string; name: string; isRequired: boolean; level?: string | null }[];
}

export interface PublicJobsResponse {
  items: PublicJobSummary[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

interface PublicJobsApiEnvelope {
  data: PublicJobSummary[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export async function getPublicCompanyPage(slug: string): Promise<PublicCompanyPage> {
  const res = await apiFetch<{ data: PublicCompanyPage }>(`/api/v1/public/companies/${encodeURIComponent(slug)}`);
  return res.data;
}

export async function getPublicJob(slug: string): Promise<PublicJobDetail> {
  const res = await apiFetch<{ data: PublicJobDetail }>(`/api/v1/public/jobs/${encodeURIComponent(slug)}`);
  return res.data;
}

export async function searchPublicJobs(params: {
  q?: string;
  city?: string;
  workModel?: string;
  contractType?: string;
  salaryMin?: number;
  isPcd?: boolean;
  page?: number;
  pageSize?: number;
  sort?: string;
}): Promise<PublicJobsResponse> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  });
  const res = await apiFetch<PublicJobsApiEnvelope | PublicJobsResponse>(
    `/api/v1/search/jobs?${qs.toString()}`
  );

  // A API responde no envelope { data, meta }; mantemos compatibilidade caso
  // algum ambiente já devolva o formato achatado.
  if ("items" in res) return res;

  return {
    items: Array.isArray(res.data) ? res.data : [],
    page: res.meta?.page ?? params.page ?? 1,
    pageSize: res.meta?.pageSize ?? params.pageSize ?? 20,
    total: res.meta?.total ?? 0,
    totalPages: res.meta?.totalPages ?? 0,
  };
}

export async function getSimilarJobs(slug: string): Promise<PublicJobSummary[]> {
  const res = await apiFetch<{ data: PublicJobSummary[] }>(
    `/api/v1/public/jobs/${encodeURIComponent(slug)}/similar`
  );
  return Array.isArray(res.data) ? res.data : [];
}

/* =============================================================================
   Planos (P05)
   ============================================================================= */

export interface PublicPlan {
  id: string;
  code: string;
  audience: string;
  name: string;
  description?: string | null;
  priceMonthCents: number;
  priceYearCents: number;
  currency: string;
  limitsJson: string;
  featuresJson: string;
}

export async function listPublicPlans(audience?: "company" | "candidate"): Promise<PublicPlan[]> {
  const qs = audience ? `?audience=${encodeURIComponent(audience)}` : "";
  const res = await apiFetch<{ data: PublicPlan[] }>(`/api/v1/plans${qs}`);
  return Array.isArray(res.data) ? res.data : [];
}

/* =============================================================================
   Perfil público de candidato (P08)
   ============================================================================= */

export interface PublicCandidateSkill {
  name: string;
  level?: string | null;
}

export interface PublicCandidateExperience {
  title: string;
  companyName: string;
  startDate?: string | null;
  endDate?: string | null;
  isCurrent?: boolean | null;
  description?: string | null;
}

export interface PublicCandidateEducation {
  institution: string;
  degree?: string | null;
  course?: string | null;
  startYear?: number | string | null;
  endYear?: number | string | null;
  status?: string | null;
}

export interface PublicCandidateLanguage {
  language: string;
  proficiency: string;
}

export interface PublicCandidateCertification {
  name: string;
  issuer?: string | null;
  issueDate?: string | null;
}

export interface PublicCandidateContact {
  email?: string | null;
  phone?: string | null;
}

export interface PublicCandidateProfileData {
  headline?: string | null;
  summary?: string | null;
  city?: string | null;
  state?: string | null;
  linkedinUrl?: string | null;
  skills: PublicCandidateSkill[];
  experiences: PublicCandidateExperience[];
  educations: PublicCandidateEducation[];
  languages: PublicCandidateLanguage[];
  certifications: PublicCandidateCertification[];
}

export interface PublicCandidateProfile {
  slug: string;
  headline?: string | null;
  about?: string | null;
  fullName: string;
  showContact: boolean;
  contact?: PublicCandidateContact | null;
  profile?: PublicCandidateProfileData | null;
  viewsCount?: number | null;
}

function normalizeCandidateProfile(raw: Partial<PublicCandidateProfile>): PublicCandidateProfile {
  const p = raw.profile ?? null;
  const profile: PublicCandidateProfileData | null = p
    ? {
        ...p,
        skills: Array.isArray(p.skills) ? p.skills : [],
        experiences: Array.isArray(p.experiences) ? p.experiences : [],
        educations: Array.isArray(p.educations) ? p.educations : [],
        languages: Array.isArray(p.languages) ? p.languages : [],
        certifications: Array.isArray(p.certifications) ? p.certifications : [],
      }
    : null;

  return {
    slug: raw.slug ?? "",
    headline: raw.headline ?? null,
    about: raw.about ?? null,
    fullName: raw.fullName?.trim() || "Candidato",
    showContact: raw.showContact === true,
    contact: raw.contact ?? null,
    profile,
    viewsCount: typeof raw.viewsCount === "number" ? raw.viewsCount : null,
  };
}

/**
 * Busca o perfil público de um candidato (opt-in).
 * Retorna `null` quando o perfil não existe (404) para que a página chame `notFound()`.
 */
export async function getPublicCandidateProfile(
  slug: string
): Promise<PublicCandidateProfile | null> {
  const res = await fetch(`${API_URL}/api/v1/public/candidates/${encodeURIComponent(slug)}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Não foi possível carregar o perfil público (HTTP ${res.status}).`);
  }

  const body: unknown = await res.json();
  if (!body || typeof body !== "object") return null;

  const envelope = body as { data?: unknown };
  const payload = envelope.data !== undefined ? envelope.data : body;
  if (!payload || typeof payload !== "object") return null;

  return normalizeCandidateProfile(payload as Partial<PublicCandidateProfile>);
}

/* =============================================================================
   Formatação e parsers auxiliares
   ============================================================================= */

const WORK_MODEL_LABELS: Record<string, string> = {
  remote: "Remoto",
  hybrid: "Híbrido",
  onsite: "Presencial",
};

const CONTRACT_TYPE_LABELS: Record<string, string> = {
  clt: "CLT",
  pj: "PJ",
  internship: "Estágio",
  apprentice: "Aprendiz",
  temporary: "Temporário",
  freelance: "Freelance",
  cooperative: "Cooperativa",
};

const SENIORITY_LABELS: Record<string, string> = {
  estagio: "Estágio",
  junior: "Júnior",
  pleno: "Pleno",
  senior: "Sênior",
  especialista: "Especialista",
  lideranca: "Liderança",
};

const SKILL_LEVEL_LABELS: Record<string, string> = {
  basic: "Básico",
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
  expert: "Especialista",
  fluent: "Fluente",
};

const PROFICIENCY_LABELS: Record<string, string> = {
  native: "Nativo",
  basic: "Básico",
  elementary: "Básico",
  intermediate: "Intermediário",
  advanced: "Avançado (C1)",
  fluent: "Fluente",
  proficient: "Proficiente",
};

function labelFromMap(value: string | null | undefined, map: Record<string, string>): string {
  const raw = (value ?? "").trim();
  if (!raw) return "";
  return map[raw.toLowerCase()] ?? raw;
}

export function formatWorkModel(value?: string | null): string {
  return labelFromMap(value, WORK_MODEL_LABELS);
}

export function formatContractType(value?: string | null): string {
  return labelFromMap(value, CONTRACT_TYPE_LABELS);
}

export function formatSeniority(value?: string | null): string {
  return labelFromMap(value, SENIORITY_LABELS);
}

export function formatSkillLevel(value?: string | null): string {
  return labelFromMap(value, SKILL_LEVEL_LABELS);
}

export function formatProficiency(value?: string | null): string {
  return labelFromMap(value, PROFICIENCY_LABELS);
}

export function formatLocation(city?: string | null, state?: string | null): string {
  const c = (city ?? "").trim();
  const s = (state ?? "").trim();
  if (c && s) return `${c}, ${s}`;
  return c || s || "Brasil";
}

export function formatSalary(
  min?: number | null,
  max?: number | null,
  visible = true
): string {
  if (!visible || (!min && !max)) return "Salário a combinar";
  const fmt = (v: number) =>
    (v / 100).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    });
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  if (min) return `A partir de ${fmt(min)}`;
  return `Até ${fmt(max!)}`;
}

export function formatBRL(cents: number, currency = "BRL"): string {
  const value = (Number.isFinite(cents) ? cents : 0) / 100;
  const hasFraction = Math.round(value * 100) % 100 !== 0;
  try {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: currency || "BRL",
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: hasFraction ? 2 : 0,
    });
  } catch {
    return `R$ ${value.toLocaleString("pt-BR", {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    })}`;
  }
}

const PLAN_FEATURE_LABELS: Record<string, string> = {
  landing_page: "Landing page pública da empresa",
  ats: "ATS completo para organizar candidaturas",
  pipeline: "Pipeline seletivo em Kanban",
  matching: "Matching explicável de candidatos",
  analytics: "Relatórios e analytics de funil",
  ai: "IA assistiva para vagas e currículos",
  custom_domain: "Domínio próprio na landing page",
  api: "Chaves de API",
  webhooks: "Webhooks e integrações",
  profile: "Perfil profissional gratuito",
  resume_ats: "Currículo ATS em PDF e DOCX",
  apply: "Candidaturas e acompanhamento",
  ai_priority: "Prioridade nas análises de IA",
  tailor: "Adaptação de currículo para vagas",
  multi_company: "Multiempresa para consultorias",
  rbac: "Permissões por papéis (RBAC)",
};

function humanizeCode(code: string): string {
  const cleaned = code.replace(/[_-]+/g, " ").trim();
  if (!cleaned) return "";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function labelPlanFeature(code: string): string {
  const key = code.trim().toLowerCase();
  return PLAN_FEATURE_LABELS[key] ?? humanizeCode(key);
}

function parseJson(raw?: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function getPlanFeatureLabels(raw?: string | null): string[] {
  const parsed = parseJson(raw);
  if (!Array.isArray(parsed)) return [];
  const labels: string[] = [];
  for (const item of parsed) {
    if (typeof item === "string") {
      const label = labelPlanFeature(item);
      if (label) labels.push(label);
      continue;
    }
    if (item && typeof item === "object") {
      const rec = item as Record<string, unknown>;
      const code = rec.code ?? rec.key;
      if (typeof code === "string") {
        labels.push(labelPlanFeature(code));
        continue;
      }
      const label = rec.label ?? rec.name ?? rec.title ?? rec.description;
      if (typeof label === "string" && label.trim()) labels.push(label.trim());
    }
  }
  return Array.from(new Set(labels));
}

export function parsePlanLimits(raw?: string | null): Record<string, number> {
  const parsed = parseJson(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  const limits: Record<string, number> = {};
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (typeof value === "number" && Number.isFinite(value)) {
      limits[key] = value;
    } else if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
      limits[key] = Number(value);
    } else if (typeof value === "boolean") {
      limits[key] = value ? 1 : 0;
    }
  }
  return limits;
}

export function formatPlanLimit(key: string, value: number): string {
  const n = Math.round(value);
  switch (key) {
    case "maxActiveJobs":
      return n < 0 ? "Vagas ativas ilimitadas" : `Até ${n} ${n === 1 ? "vaga ativa" : "vagas ativas"}`;
    case "maxMembers":
      return n < 0 ? "Usuários ilimitados" : `Até ${n} ${n === 1 ? "usuário" : "usuários"} na equipe`;
    case "aiCredits":
      return n < 0 ? "Créditos de IA ilimitados" : `${n.toLocaleString("pt-BR")} créditos de IA / mês`;
    case "maxResumes":
      return n < 0 ? "Currículos ilimitados" : `Até ${n} ${n === 1 ? "currículo" : "currículos"}`;
    case "maxCompanies":
      return n < 0 ? "Empresas ilimitadas" : `Até ${n} ${n === 1 ? "empresa" : "empresas"}`;
    default:
      return `${humanizeCode(key)}: ${n < 0 ? "ilimitado" : n.toLocaleString("pt-BR")}`;
  }
}

export function getPlanLimitLabels(raw?: string | null): string[] {
  return Object.entries(parsePlanLimits(raw)).map(([key, value]) => formatPlanLimit(key, value));
}

function parseStringArray(raw?: string | null): string[] {
  const parsed = parseJson(raw);
  if (!Array.isArray(parsed)) return [];
  const out: string[] = [];
  for (const item of parsed) {
    if (typeof item === "string" && item.trim()) out.push(item.trim());
  }
  return out;
}

/**
 * Resolve os benefícios da landing page: prioriza o campo `benefits` retornado
 * pela API e, na ausência dele, faz o parse de `benefitsJson`.
 */
export function resolveCompanyBenefits(input: {
  benefits?: PublicBenefit[] | null;
  benefitsJson?: string | null;
}): string[] {
  const fromField = Array.isArray(input.benefits)
    ? input.benefits
        .map((b) => (typeof b === "string" ? b : b?.name ?? b?.title ?? ""))
        .map((b) => b.trim())
        .filter((b) => b.length > 0)
    : [];
  if (fromField.length > 0) return fromField;
  return parseStringArray(input.benefitsJson);
}
