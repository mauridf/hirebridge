import { apiFetch } from "./api";

// =============================================================================
// Company
// =============================================================================

export interface CompanyDetail {
  id: string;
  legalName: string;
  tradeName: string;
  slug: string;
  cnpj?: string;
  segment?: string;
  size?: string;
  description?: string;
  culture?: string;
  foundedYear?: number;
  website?: string;
  email?: string;
  phoneE164?: string;
  linkedinUrl?: string;
  instagramUrl?: string;
  logoUrl?: string;
  coverUrl?: string;
  primaryColor?: string;
  status: string;
}

export async function getCompany(id: string): Promise<CompanyDetail> {
  const res = await apiFetch<{ data: CompanyDetail }>(`/api/v1/companies/${id}`);
  return res.data;
}

// =============================================================================
// Dashboard
// =============================================================================

export interface CompanyDashboard {
  period: { from: string; to: string };
  jobs: { active: number; paused: number; closed: number };
  applications: { total: number; new: number; inReview: number };
  funnel: { stage: string; count: number; conversion: number }[];
  sources: { source: string; count: number }[];
  timeToHireDays?: number;
  landingPage: { views: number; clicks: number; conversion: number };
  aiCredits: { used: number; limit: number };
}

export async function getCompanyDashboard(id: string): Promise<CompanyDashboard> {
  const res = await apiFetch<{ data: CompanyDashboard }>(`/api/v1/companies/${id}/dashboard`);
  return res.data;
}

// =============================================================================
// Jobs
// =============================================================================

export interface JobListItem {
  id: string;
  title: string;
  slug: string;
  area?: string;
  seniority: string;
  workModel: string;
  contractType: string;
  status: string;
  publishedAt?: string;
  vacanciesCount: number;
  salaryMinCents?: number;
  salaryMaxCents?: number;
  salaryVisible: boolean;
  applicationsCount: number;
}

export interface PagedJobs {
  items: JobListItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export async function listCompanyJobs(
  companyId: string,
  params: { status?: string; q?: string; page?: number; pageSize?: number; sort?: string } = {}
): Promise<PagedJobs> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  });
  return apiFetch<PagedJobs>(`/api/v1/companies/${companyId}/jobs?${qs.toString()}`);
}

export interface CreateJobData {
  title: string;
  area?: string;
  seniority: string;
  educationLevel: string;
  workModel: string;
  workPeriod: string;
  contractType: string;
  description: string;
  responsibilities?: string;
  requirements?: string;
  niceToHave?: string;
  salaryMinCents?: number;
  salaryMaxCents?: number;
  salaryVisible?: boolean;
  vacanciesCount?: number;
  isPcd?: boolean;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
}

export async function createJob(companyId: string, data: CreateJobData): Promise<{ id: string; slug: string; status: string }> {
  const res = await apiFetch<{ data: { id: string; slug: string; status: string } }>(
    `/api/v1/companies/${companyId}/jobs`,
    { method: "POST", body: JSON.stringify(data) }
  );
  return res.data;
}

export interface JobDetail {
  id: string;
  companyId: string;
  title: string;
  slug: string;
  area?: string;
  department?: string;
  seniority: string;
  educationLevel: string;
  workModel: string;
  workPeriod: string;
  contractType: string;
  description: string;
  responsibilities?: string;
  requirements?: string;
  niceToHave?: string;
  salaryMinCents?: number;
  salaryMaxCents?: number;
  salaryCurrency: string;
  salaryPeriod: string;
  salaryVisible: boolean;
  vacanciesCount: number;
  isPcd: boolean;
  isConfidential: boolean;
  status: string;
  visibility: string;
  publishedAt?: string;
  expiresAt?: string;
  closedAt?: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  requireResume: boolean;
  requireCoverLetter: boolean;
  viewsCount: number;
  applicationsCount: number;
}

export async function getJob(id: string): Promise<JobDetail> {
  const res = await apiFetch<{ data: JobDetail }>(`/api/v1/jobs/${id}`);
  return res.data;
}

export async function publishJob(id: string): Promise<{ id: string; status: string; publishedAt?: string; publicUrl: string }> {
  const res = await apiFetch<{ data: { id: string; status: string; publishedAt?: string; publicUrl: string } }>(
    `/api/v1/jobs/${id}/publish`,
    { method: "POST" }
  );
  return res.data;
}

export async function pauseJob(id: string): Promise<void> {
  await apiFetch(`/api/v1/jobs/${id}/pause`, { method: "POST" });
}

export async function resumeJob(id: string): Promise<void> {
  await apiFetch(`/api/v1/jobs/${id}/resume`, { method: "POST" });
}

export async function closeJob(id: string): Promise<void> {
  await apiFetch(`/api/v1/jobs/${id}/close`, { method: "POST" });
}

export async function duplicateJob(id: string): Promise<{ id: string; slug: string }> {
  const res = await apiFetch<{ data: { id: string; slug: string } }>(`/api/v1/jobs/${id}/duplicate`, { method: "POST" });
  return res.data;
}

export interface JobStats {
  views: number;
  applications: number;
  conversion: number;
}

export async function getJobStats(id: string): Promise<JobStats> {
  const res = await apiFetch<{ data: JobStats }>(`/api/v1/jobs/${id}/stats`);
  return res.data;
}

// =============================================================================
// Pipeline (E14)
// =============================================================================

export interface PipelineCard {
  applicationId: string;
  candidateId: string;
  candidateName: string;
  candidateHeadline?: string;
  matchScore?: number;
  status: string;
  appliedAt: string;
  lastStageAt: string;
  slaDueAt?: string;
  slaDaysRemaining?: number;
  isSlaOverdue: boolean;
  priority: number;
}

export interface PipelineStage {
  stageId: string;
  name: string;
  sortOrder: number;
  slaDays?: number;
  count: number;
  overdueCount: number;
  cards: PipelineCard[];
}

export interface JobPipeline {
  jobId: string;
  jobTitle: string;
  totalApplications: number;
  slaOverdue: number;
  stages: PipelineStage[];
}

export async function getJobPipeline(jobId: string): Promise<JobPipeline> {
  const res = await apiFetch<{ data: JobPipeline }>(`/api/v1/jobs/${jobId}/pipeline`);
  return res.data;
}

// =============================================================================
// Helpers
// =============================================================================

export function jobStatusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: "Rascunho",
    published: "Publicada",
    paused: "Pausada",
    closed: "Encerrada",
    archived: "Arquivada",
  };
  return map[status] ?? status;
}

export function jobStatusColor(status: string): string {
  switch (status) {
    case "published": return "bg-success-bg text-light-on-surface";
    case "draft": return "bg-warning-bg text-light-on-surface";
    case "paused": return "bg-info-bg text-light-on-surface";
    case "closed": return "bg-light-surface-container text-light-on-surface-variant";
    default: return "bg-light-surface-container text-light-on-surface-variant";
  }
}

export function workModelLabel(m: string): string {
  const map: Record<string, string> = { onsite: "Presencial", hybrid: "Híbrido", remote: "Remoto" };
  return map[m] ?? m;
}

export function seniorityLabel(s: string): string {
  const map: Record<string, string> = {
    estagio: "Estágio", junior: "Júnior", pleno: "Pleno", senior: "Sênior",
    especialista: "Especialista", lideranca: "Liderança",
  };
  return map[s] ?? s;
}

export function formatSalaryCents(cents?: number): string {
  if (!cents) return "";
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

export function contractTypeLabel(c: string): string {
  const map: Record<string, string> = {
    clt: "CLT", pj: "PJ", internship: "Estágio", apprentice: "Aprendiz",
    temporary: "Temporário", freelance: "Freelancer", cooperative: "Cooperativa",
  };
  return map[c] ?? c;
}

// =============================================================================
// Pipeline (E14) — ações
// =============================================================================

export async function moveApplicationStage(applicationId: string, stageId: string, note?: string): Promise<void> {
  await apiFetch(`/api/v1/applications/${applicationId}/stage`, {
    method: "PATCH",
    body: JSON.stringify({ stageId, note }),
  });
}

export async function bulkMoveStage(jobId: string, applicationIds: string[], stageId: string, note?: string): Promise<void> {
  await apiFetch(`/api/v1/jobs/${jobId}/applications/bulk-move`, {
    method: "POST",
    body: JSON.stringify({ applicationIds, stageId, note }),
  });
}

export async function rejectApplication(applicationId: string, reason: string, reasonCode?: string): Promise<void> {
  await apiFetch(`/api/v1/applications/${applicationId}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason, reasonCode }),
  });
}

// =============================================================================
// Configurações da vaga (E09)
// =============================================================================

export interface JobStageInput {
  name: string;
  kind: string;
  sortOrder: number;
  slaDays?: number;
}

export interface ScreeningQuestionInput {
  question: string;
  kind: string;
  options?: string;
  isRequired: boolean;
  isKnockout: boolean;
  expectedAnswer?: string;
  sortOrder: number;
}

export async function updateJobStages(jobId: string, stages: JobStageInput[]): Promise<void> {
  await apiFetch(`/api/v1/jobs/${jobId}/stages`, { method: "PUT", body: JSON.stringify({ stages }) });
}

export async function addScreeningQuestion(jobId: string, q: ScreeningQuestionInput): Promise<string> {
  const res = await apiFetch<{ data: { id: string } }>(`/api/v1/jobs/${jobId}/screening-questions`, {
    method: "POST",
    body: JSON.stringify(q),
  });
  return res.data.id;
}

export async function removeScreeningQuestion(jobId: string, questionId: string): Promise<void> {
  await apiFetch(`/api/v1/jobs/${jobId}/screening-questions/${questionId}`, { method: "DELETE" });
}

// =============================================================================
// Métricas da vaga (E10)
// =============================================================================

export interface JobStatsDetail {
  jobId: string;
  totalApplications: number;
  newApplications: number;
  inReview: number;
  interviews: number;
  offers: number;
  hires: number;
  rejected: number;
  withdrawn: number;
  slaOverdue: number;
  byStage: { stageId: string; name: string; count: number }[];
  bySource: { source: string; count: number }[];
}

export async function getJobStatsDetail(jobId: string): Promise<JobStatsDetail> {
  const res = await apiFetch<{ data: JobStatsDetail }>(`/api/v1/jobs/${jobId}/stats`);
  return res.data;
}

// =============================================================================
// Banco de talentos (E14/E16)
// =============================================================================

export interface TalentPoolItem {
  id: string;
  candidateId: string;
  candidateName: string;
  headline?: string;
  tags: string[];
  notes?: string;
  expiresAt: string;
  createdAt: string;
}

export async function listTalentPool(companyId: string, q?: string): Promise<TalentPoolItem[]> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : "";
  const res = await apiFetch<{ data: TalentPoolItem[] }>(`/api/v1/companies/${companyId}/talent-pool${qs}`);
  return res.data;
}

// =============================================================================
// Helpers de pipeline
// =============================================================================

export function applicationStatusLabel(status: string): string {
  const map: Record<string, string> = {
    received: "Recebida",
    screening: "Triagem",
    interview: "Entrevista",
    offer: "Proposta",
    hired: "Contratado",
    rejected: "Reprovado",
    withdrawn: "Desistiu",
    talent_pool: "Banco de talentos",
  };
  return map[status] ?? status;
}

export function matchScoreColor(score?: number): string {
  if (!score) return "bg-light-surface-container text-light-on-surface-variant";
  if (score >= 90) return "bg-success-bg text-light-on-surface";
  if (score >= 75) return "bg-light-primary-container text-light-on-primary-container";
  return "bg-light-surface-container text-light-on-surface";
}

