import { apiFetch, ApiException, API_URL, getApiToken } from "./api";

/** Baixa o currículo anexado a uma candidatura (autenticado, via blob). */
export async function downloadApplicationResume(
  applicationId: string,
  format: "pdf" | "docx" = "pdf"
): Promise<Blob> {
  const url = `${API_URL}/api/v1/applications/${applicationId}/resume?format=${format}`;
  const doFetch = (token: string | null) =>
    fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });

  let res = await doFetch(getApiToken());
  if (res.status === 401) {
    const refresh = await fetch("/api/auth/refresh", { method: "POST" });
    if (refresh.ok) {
      const data = (await refresh.json()) as { accessToken?: string };
      if (data.accessToken) res = await doFetch(data.accessToken);
    }
  }
  if (!res.ok) throw new Error("Não foi possível baixar o currículo.");
  return res.blob();
}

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

export interface MyCompanySummary {
  id: string;
  name: string;
  slug: string;
  role: CompanyRole | string;
  activeJobs?: number;
}

/** Lista as empresas às quais o usuário autenticado tem acesso. */
export async function listMyCompanies(): Promise<MyCompanySummary[]> {
  const res = await apiFetch<{ data: MyCompanySummary[] }>("/api/v1/companies");
  return res.data ?? [];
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
  location?: { city?: string; state?: string } | null;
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
  /** Presente quando o backend inclui a configuração completa da vaga no detalhe. */
  stages?: JobStageDto[];
  screeningQuestions?: ScreeningQuestionDto[];
}

export interface JobStageDto {
  id?: string;
  name: string;
  kind: string;
  sortOrder: number;
  slaDays?: number | null;
}

export interface ScreeningQuestionDto {
  id: string;
  question: string;
  kind: string;
  options?: string | null;
  isRequired: boolean;
  isKnockout: boolean;
  expectedAnswer?: string | null;
  sortOrder: number;
}

export async function getJob(id: string): Promise<JobDetail> {
  const res = await apiFetch<{ data: JobDetail }>(`/api/v1/jobs/${id}`);
  return res.data;
}

export interface UpdateJobData {
  title: string;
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
  salaryVisible?: boolean;
  vacanciesCount?: number;
  isPcd?: boolean;
  isConfidential?: boolean;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  requireResume?: boolean;
  requireCoverLetter?: boolean;
}

export async function updateJob(id: string, data: UpdateJobData): Promise<void> {
  await apiFetch(`/api/v1/jobs/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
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

export function educationLevelLabel(level: string): string {
  const map: Record<string, string> = {
    fundamental: "Ensino fundamental",
    medio: "Ensino médio",
    tecnico: "Ensino técnico",
    superior_incompleto: "Superior incompleto",
    superior: "Ensino superior",
    pos: "Pós-graduação",
    mestrado: "Mestrado",
    doutorado: "Doutorado",
    livre: "Livre",
  };
  return map[level] ?? level;
}

export function workPeriodLabel(period: string): string {
  const map: Record<string, string> = {
    full_time: "Tempo integral",
    part_time: "Meio período",
    night: "Noturno",
    shift: "Turnos",
    flexible: "Flexível",
    rota: "Escala",
  };
  return map[period] ?? period;
}

export function stageKindLabel(kind: string): string {
  const map: Record<string, string> = {
    screening: "Triagem",
    interview: "Entrevista",
    assessment: "Avaliação técnica",
    offer: "Proposta",
    hired: "Contratação",
    rejected: "Reprovação",
    talent_pool: "Banco de talentos",
  };
  return map[kind] ?? kind;
}

export function screeningQuestionKindLabel(kind: string): string {
  const map: Record<string, string> = {
    text: "Texto livre",
    single_choice: "Escolha única",
    multi_choice: "Múltipla escolha",
    boolean: "Sim/Não",
    number: "Número",
  };
  return map[kind] ?? kind;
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

// =============================================================================
// Aplicação (detalhe, timeline, notas, ações) — E12
// =============================================================================

export interface ApplicationDetail {
  id: string;
  jobId: string;
  companyId: string;
  candidateId: string;
  stageId?: string;
  status: string;
  source: string;
  matchScore?: number;
  matchBreakdownJson?: string;
  rejectionReason?: string;
  rejectedAt?: string;
  withdrawnAt?: string;
  hiredAt?: string;
  appliedAt: string;
  lastStageAt: string;
  events: ApplicationEventDto[];
  notes: ApplicationNoteDto[];
  // Campos opcionais que o backend pode expor no detalhe da candidatura.
  candidateName?: string;
  candidateHeadline?: string;
  candidateCity?: string;
  candidateState?: string;
  candidateEmail?: string;
  candidatePhone?: string;
  jobTitle?: string;
  resumeId?: string;
  resumeUrl?: string;
}

export interface JobApplicationItem {
  id: string;
  jobId: string;
  candidateId: string;
  stageId?: string;
  status: string;
  matchScore?: number;
  appliedAt: string;
  candidateName?: string;
  candidateHeadline?: string;
}

export async function listJobApplications(
  jobId: string,
  params: { status?: string; stageId?: string } = {}
): Promise<JobApplicationItem[]> {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.stageId) qs.set("stageId", params.stageId);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch<{ data: JobApplicationItem[] }>(
    `/api/v1/jobs/${jobId}/applications${query}`
  );
  return res.data ?? [];
}

export interface ApplicationEventDto {
  type: string;
  fromStatus?: string;
  toStatus?: string;
  fromStageId?: string;
  toStageId?: string;
  actorId?: string;
  note?: string;
  createdAt: string;
}

export interface ApplicationNoteDto {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export async function getApplication(id: string): Promise<ApplicationDetail> {
  const res = await apiFetch<{ data: ApplicationDetail }>(`/api/v1/applications/${id}`);
  return res.data;
}

export async function addApplicationNote(id: string, body: string): Promise<string> {
  const res = await apiFetch<{ data: { id: string } }>(`/api/v1/applications/${id}/notes`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });
  return res.data.id;
}

export async function hireApplication(id: string): Promise<void> {
  await apiFetch(`/api/v1/applications/${id}/hire`, { method: "POST" });
}

// =============================================================================
// Entrevistas (E13, E14)
// =============================================================================

export interface InterviewItem {
  id: string;
  applicationId: string;
  title: string;
  scheduledAt: string;
  durationMin: number;
  modality: string;
  status: string;
}

export interface InterviewDetail extends InterviewItem {
  companyId: string;
  location?: string;
  meetingUrl?: string;
  feedbacks: InterviewFeedbackDto[];
}

export interface InterviewFeedbackDto {
  id: string;
  interviewerId: string;
  scorecardJson: string;
  recommendation?: string;
  notes?: string;
  submittedAt?: string;
}

export async function listCompanyInterviews(companyId: string, from?: string, to?: string): Promise<InterviewItem[]> {
  const qs = new URLSearchParams();
  if (from) qs.set("from", from);
  if (to) qs.set("to", to);
  const res = await apiFetch<{ data: InterviewItem[] }>(`/api/v1/companies/${companyId}/interviews?${qs.toString()}`);
  return res.data;
}

export async function getInterview(id: string): Promise<InterviewDetail> {
  const res = await apiFetch<{ data: InterviewDetail }>(`/api/v1/interviews/${id}`);
  return res.data;
}

export async function scheduleInterview(applicationId: string, data: {
  title: string; kind: string; scheduledAt: string; durationMin: number; modality: string;
  location?: string; meetingUrl?: string; interviewerIds?: string[];
}): Promise<string> {
  const res = await apiFetch<{ data: { id: string } }>(`/api/v1/applications/${applicationId}/interviews`, {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data.id;
}

export async function rescheduleInterview(id: string, data: { scheduledAt: string; durationMin: number; meetingUrl?: string }): Promise<void> {
  await apiFetch(`/api/v1/interviews/${id}`, { method: "PATCH", body: JSON.stringify(data) });
}

export async function cancelInterview(id: string): Promise<void> {
  await apiFetch(`/api/v1/interviews/${id}/cancel`, { method: "POST" });
}

export async function completeInterview(id: string): Promise<void> {
  await apiFetch(`/api/v1/interviews/${id}/complete`, { method: "POST" });
}

export async function submitInterviewFeedback(id: string, data: { scorecardJson: string; recommendation?: string; notes?: string }): Promise<void> {
  await apiFetch(`/api/v1/interviews/${id}/feedback`, { method: "POST", body: JSON.stringify(data) });
}

// =============================================================================
// Propostas (E15, E17)
// =============================================================================

export interface OfferItem {
  id: string;
  applicationId: string;
  title: string;
  salaryCents: number;
  currency: string;
  contractType: string;
  startDate?: string;
  expiresAt: string;
  status: string;
  sentAt?: string;
}

export interface OfferDetail extends OfferItem {
  benefitsJson?: string;
  respondedAt?: string;
}

export async function listCompanyOffers(companyId: string): Promise<OfferItem[]> {
  const res = await apiFetch<{ data: OfferItem[] }>(`/api/v1/companies/${companyId}/offers`);
  return res.data;
}

export async function getOffer(id: string): Promise<OfferDetail> {
  const res = await apiFetch<{ data: OfferDetail }>(`/api/v1/offers/${id}`);
  return res.data;
}

export async function createOffer(applicationId: string, data: {
  title: string; salaryCents: number; currency?: string; contractType: string;
  benefitsJson?: string; startDate?: string; expiresAt: string;
}): Promise<{ id: string; status: string; expiresAt: string }> {
  const res = await apiFetch<{ data: { id: string; status: string; expiresAt: string } }>(`/api/v1/applications/${applicationId}/offers`, {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function sendOffer(id: string): Promise<void> {
  await apiFetch(`/api/v1/offers/${id}/send`, { method: "POST" });
}

export async function cancelOffer(id: string): Promise<void> {
  await apiFetch(`/api/v1/offers/${id}/cancel`, { method: "POST" });
}

export function offerStatusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: "Rascunho", sent: "Enviada", accepted: "Aceita",
    declined: "Recusada", expired: "Expirada", canceled: "Cancelada",
  };
  return map[status] ?? status;
}

export function offerStatusColor(status: string): string {
  switch (status) {
    case "accepted": return "bg-success-bg text-light-on-surface";
    case "declined": return "bg-danger-bg text-light-on-surface";
    case "sent": return "bg-light-primary-container text-light-on-primary-container";
    case "draft": return "bg-light-surface-container text-navy-900";
    case "expired": return "bg-warning-bg text-light-on-surface";
    default: return "bg-light-surface-container text-light-on-surface-variant";
  }
}

// =============================================================================
// Landing page (E19)
// =============================================================================

export interface CompanyPageDetail {
  id: string;
  companyId: string;
  slug: string;
  headline?: string;
  subheadline?: string;
  about?: string;
  culture?: string;
  benefitsJson: string;
  sectionsJson: string;
  themeJson: string;
  seoJson: string;
  status: string;
  customDomain?: string;
  publishedAt?: string;
  viewsCount: number;
}

export async function getCompanyPage(companyId: string): Promise<CompanyPageDetail> {
  const res = await apiFetch<{ data: CompanyPageDetail }>(`/api/v1/companies/${companyId}/page`);
  return res.data;
}

export async function upsertCompanyPage(companyId: string, data: {
  headline?: string; subheadline?: string; about?: string; culture?: string;
  benefitsJson?: string; sectionsJson?: string; themeJson?: string; seoJson?: string;
}): Promise<CompanyPageDetail> {
  const res = await apiFetch<{ data: CompanyPageDetail }>(`/api/v1/companies/${companyId}/page`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function publishCompanyPage(companyId: string): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/page/publish`, { method: "POST" });
}

export async function unpublishCompanyPage(companyId: string): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/page/unpublish`, { method: "POST" });
}

// =============================================================================
// Equipe — Membros (E22)
// =============================================================================

export type CompanyRole = "owner" | "admin" | "recruiter" | "viewer";

export interface CompanyMember {
  userId: string;
  fullName: string;
  email: string;
  role: CompanyRole;
  joinedAt: string;
  lastActiveAt?: string;
  isCurrentUser?: boolean;
}

export async function listCompanyMembers(companyId: string): Promise<CompanyMember[]> {
  const res = await apiFetch<{ data: CompanyMember[] }>(`/api/v1/companies/${companyId}/members`);
  return res.data;
}

export async function updateMemberRole(
  companyId: string,
  userId: string,
  role: CompanyRole
): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/members/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

export async function removeMember(companyId: string, userId: string): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/members/${userId}`, {
    method: "DELETE",
  });
}

// =============================================================================
// Equipe — Convites (E23)
// =============================================================================

export interface CompanyInvitation {
  id: string;
  email: string;
  role: CompanyRole;
  department?: string;
  invitedByName?: string;
  invitedByEmail?: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: string;
  createdAt: string;
  acceptedAt?: string;
}

export interface CreateInvitationData {
  email: string;
  role: CompanyRole;
  department?: string;
}

export async function listCompanyInvitations(companyId: string): Promise<CompanyInvitation[]> {
  const res = await apiFetch<{ data: CompanyInvitation[] }>(`/api/v1/companies/${companyId}/invitations`);
  return res.data;
}

export async function createInvitation(
  companyId: string,
  data: CreateInvitationData
): Promise<CompanyInvitation> {
  const res = await apiFetch<{ data: CompanyInvitation }>(`/api/v1/companies/${companyId}/invitations`, {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function deleteInvitation(companyId: string, invitationId: string): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/invitations/${invitationId}`, {
    method: "DELETE",
  });
}

export async function resendInvitation(companyId: string, invitationId: string): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/invitations/${invitationId}/resend`, {
    method: "POST",
  });
}

// =============================================================================
// Helpers de papéis (E22)
// =============================================================================

export function roleLabel(role: CompanyRole | string): string {
  const map: Record<string, string> = {
    owner: "Owner",
    admin: "Admin",
    recruiter: "Recruiter",
    viewer: "Viewer",
  };
  return map[role] ?? role;
}

export function roleColor(role: CompanyRole | string): string {
  switch (role) {
    case "owner":
      return "bg-navy-900 text-dark-on-surface";
    case "admin":
      return "bg-light-primary-container text-light-on-primary-container";
    case "recruiter":
      return "bg-info-bg text-light-on-surface";
    case "viewer":
      return "bg-light-surface-container text-light-on-surface-variant";
    default:
      return "bg-light-surface-container text-light-on-surface-variant";
  }
}

export function rolePermissionsDescription(role: CompanyRole | string): string {
  const map: Record<string, string> = {
    owner: "Acesso total, equipe e assinatura",
    admin: "Vagas, pipeline, landing e equipe",
    recruiter: "Publicar vagas, triagem e propostas",
    viewer: "Somente leitura e scorecards",
  };
  return map[role] ?? "";
}

export function invitationStatusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: "Pendente",
    accepted: "Aceito",
    revoked: "Revogado",
    expired: "Expirado",
  };
  return map[status] ?? status;
}

export function invitationStatusColor(status: string): string {
  switch (status) {
    case "accepted":
      return "bg-success-bg text-light-on-surface";
    case "pending":
      return "bg-light-primary-container text-light-on-primary-container";
    case "expired":
      return "bg-warning-bg text-light-on-surface";
    case "revoked":
      return "bg-danger-bg text-light-on-surface";
    default:
      return "bg-light-surface-container text-light-on-surface-variant";
  }
}

export function formatRelativeExpiry(expiresAt: string): string {
  const now = Date.now();
  const target = new Date(expiresAt).getTime();
  const diffMs = target - now;
  if (diffMs <= 0) return "Expirado";
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 24) return `${diffHours} horas`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} dias`;
}

export function formatDateBR(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// =============================================================================
// Analytics (E21)
// =============================================================================

export interface AnalyticsOverview {
  period: { from: string; to: string };
  jobs: { active: number; paused: number; closed: number };
  applications: { total: number; new: number; inReview: number };
  funnel: { stage: string; count: number; conversion: number }[];
  sources: { source: string; count: number }[];
  timeToHireDays?: number;
  landingPage: { views: number; clicks: number; conversion: number };
  aiCredits: { used: number; limit: number };
}

export interface AnalyticsFunnel {
  period: { from: string; to: string };
  totalApplications: number;
  hireRate: number;
  stages: {
    stage: string;
    count: number;
    conversionFromPrevious: number;
    conversionFromTotal: number;
  }[];
}

export interface AnalyticsSources {
  period: { from: string; to: string };
  sources: {
    source: string;
    count: number;
    percentage: number;
  }[];
}

export interface AnalyticsTimeToHire {
  period: { from: string; to: string };
  totalDays: number;
  stages: {
    from: string;
    to: string;
    averageDays: number;
  }[];
}

export interface AnalyticsJobBreakdown {
  jobId: string;
  jobTitle: string;
  applications: number;
  interviews: number;
  offers: number;
  hires: number;
  avgMatchScore?: number;
}

export interface AnalyticsExportRequest {
  type: string;
  periodFrom: string;
  periodTo: string;
  format: "xlsx" | "csv" | "pdf";
}

export interface AnalyticsExportJob {
  jobId: string;
  status: "pending" | "processing" | "ready" | "failed";
  downloadUrl?: string;
  fileName?: string;
  sizeBytes?: number;
  createdAt: string;
  expiresAt?: string;
  reportType: string;
  periodFrom?: string;
  periodTo?: string;
  format: string;
  generatedBy?: string;
}

export async function getAnalyticsOverview(
  companyId: string,
  params: { from?: string; to?: string } = {}
): Promise<AnalyticsOverview> {
  const qs = new URLSearchParams();
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch<{ data: AnalyticsOverview }>(
    `/api/v1/companies/${companyId}/analytics/overview${query}`
  );
  return res.data;
}

export async function getAnalyticsFunnel(
  companyId: string,
  params: { from?: string; to?: string; jobId?: string } = {}
): Promise<AnalyticsFunnel> {
  const qs = new URLSearchParams();
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);
  if (params.jobId) qs.set("jobId", params.jobId);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch<{ data: AnalyticsFunnel }>(
    `/api/v1/companies/${companyId}/analytics/funnel${query}`
  );
  return res.data;
}

export async function getAnalyticsSources(
  companyId: string,
  params: { from?: string; to?: string; jobId?: string } = {}
): Promise<AnalyticsSources> {
  const qs = new URLSearchParams();
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);
  if (params.jobId) qs.set("jobId", params.jobId);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch<{ data: AnalyticsSources }>(
    `/api/v1/companies/${companyId}/analytics/sources${query}`
  );
  return res.data;
}

export async function getAnalyticsTimeToHire(
  companyId: string,
  params: { from?: string; to?: string; jobId?: string } = {}
): Promise<AnalyticsTimeToHire> {
  const qs = new URLSearchParams();
  if (params.from) qs.set("from", params.from);
  if (params.to) qs.set("to", params.to);
  if (params.jobId) qs.set("jobId", params.jobId);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch<{ data: AnalyticsTimeToHire }>(
    `/api/v1/companies/${companyId}/analytics/time-to-hire${query}`
  );
  return res.data;
}

export async function requestAnalyticsExport(
  companyId: string,
  data: AnalyticsExportRequest
): Promise<AnalyticsExportJob> {
  const res = await apiFetch<{ data: AnalyticsExportJob }>(
    `/api/v1/companies/${companyId}/analytics/export`,
    { method: "POST", body: JSON.stringify(data) }
  );
  return res.data;
}

export async function getAnalyticsExportStatus(
  exportJobId: string
): Promise<AnalyticsExportJob> {
  const res = await apiFetch<{ data: AnalyticsExportJob }>(
    `/api/v1/analytics/export/${exportJobId}`
  );
  return res.data;
}

export async function listAnalyticsExports(
  companyId: string
): Promise<AnalyticsExportJob[]> {
  const res = await apiFetch<{ data: AnalyticsExportJob[] }>(
    `/api/v1/companies/${companyId}/analytics/exports`
  );
  return res.data ?? [];
}

// =============================================================================
// Helpers de Analytics
// =============================================================================

export function analyticsPeriodLabel(period: "30d" | "90d" | "year"): string {
  const map = { "30d": "Últimos 30 dias", "90d": "Últimos 90 dias", year: "Ano de 2026" };
  return map[period];
}

export function analyticsPeriodRange(period: "30d" | "90d" | "year"): { from: string; to: string } {
  const now = new Date();
  const to = now.toISOString().slice(0, 10);
  if (period === "year") {
    return { from: `${now.getFullYear()}-01-01`, to };
  }
  const days = period === "30d" ? 30 : 90;
  const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return { from, to };
}

export function sourceLabel(source: string): string {
  const map: Record<string, string> = {
    landing_page: "Landing pública",
    search: "Busca de vagas HireBridge",
    direct: "Link direto / Indicação",
    referral: "Indicação",
    linkedin: "LinkedIn",
  };
  return map[source] ?? source;
}

export function exportFormatLabel(format: string): string {
  const map: Record<string, string> = {
    xlsx: "XLSX",
    csv: "CSV",
    pdf: "PDF",
  };
  return map[format] ?? format.toUpperCase();
}

export function exportFormatColor(format: string): string {
  switch (format) {
    case "xlsx":
      return "bg-light-primary-container text-light-on-primary-container";
    case "pdf":
      return "bg-info-bg text-light-on-surface";
    case "csv":
      return "bg-light-surface-container text-light-on-surface-variant";
    default:
      return "bg-light-surface-container text-light-on-surface-variant";
  }
}

export function exportStatusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: "Pendente",
    processing: "Processando",
    ready: "Pronto",
    failed: "Falhou",
  };
  return map[status] ?? status;
}

export function exportReportTypeLabel(type: string): string {
  const map: Record<string, string> = {
    funnel: "Funil consolidado de vagas",
    sla: "SLA e produtividade por recrutador",
    sources: "Fontes de captação e conversão",
    offers: "Propostas enviadas e taxa de aceite",
    lgpd: "Auditoria LGPD e retenção de currículos",
  };
  return map[type] ?? type;
}

// =============================================================================
// Configurações da empresa (E28)
// =============================================================================

export interface UpdateCompanyData {
  legalName?: string;
  tradeName?: string;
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
}

export async function updateCompany(
  companyId: string,
  data: UpdateCompanyData
): Promise<CompanyDetail> {
  const res = await apiFetch<{ data: CompanyDetail }>(`/api/v1/companies/${companyId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
  return res.data;
}

// =============================================================================
// Uso, dados fiscais, notificações e LGPD (E27/E28)
// =============================================================================

export interface NotificationPreferencesData {
  newApplications: boolean;
  stageChanges: boolean;
  interviewReminders: boolean;
  weeklyDigest: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferencesData = {
  newApplications: true,
  stageChanges: true,
  interviewReminders: true,
  weeklyDigest: false,
};

export async function getNotificationPreferences(
  companyId: string
): Promise<NotificationPreferencesData> {
  const res = await apiFetch<{ data: NotificationPreferencesData }>(
    `/api/v1/companies/${companyId}/notification-preferences`
  );
  return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...(res.data ?? {}) };
}

export async function updateNotificationPreferences(
  companyId: string,
  data: NotificationPreferencesData
): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/notification-preferences`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export interface LgpdPolicyData {
  retentionMonths: number;
  anonymizeRejected: boolean;
  consentRequired: boolean;
}

export const DEFAULT_LGPD_POLICY: LgpdPolicyData = {
  retentionMonths: 24,
  anonymizeRejected: true,
  consentRequired: true,
};

export async function getLgpdPolicy(companyId: string): Promise<LgpdPolicyData> {
  const res = await apiFetch<{ data: LgpdPolicyData }>(
    `/api/v1/companies/${companyId}/lgpd-policy`
  );
  return { ...DEFAULT_LGPD_POLICY, ...(res.data ?? {}) };
}

export async function updateLgpdPolicy(
  companyId: string,
  data: LgpdPolicyData
): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/lgpd-policy`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// =============================================================================
// Domínio próprio da landing page (E20)
// =============================================================================

export async function setCompanyPageDomain(
  companyId: string,
  domain: string
): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/page/domain`, {
    method: "POST",
    body: JSON.stringify({ domain }),
  });
}

export async function removeCompanyPageDomain(companyId: string): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/page/domain`, {
    method: "DELETE",
  });
}

// =============================================================================
// Endereços / locais (E22)
// =============================================================================

export interface CompanyAddress {
  id: string;
  label?: string;
  zipcode: string;
  street: string;
  number?: string;
  complement?: string;
  district?: string;
  city: string;
  state: string;
  country?: string;
  isPrimary: boolean;
}

export interface AddCompanyAddressData {
  label?: string;
  zipcode: string;
  street: string;
  number?: string;
  complement?: string;
  district?: string;
  city: string;
  state: string;
  country?: string;
  isPrimary: boolean;
}

/**
 * Lista os endereços da empresa. O backend pode ainda não expor a listagem
 * (404) — nesse caso retornamos lista vazia de forma defensiva.
 */
export async function listCompanyAddresses(
  companyId: string
): Promise<CompanyAddress[]> {
  try {
    const res = await apiFetch<{ data: CompanyAddress[] }>(
      `/api/v1/companies/${companyId}/addresses`
    );
    return res.data ?? [];
  } catch (err) {
    if (err instanceof ApiException && err.error.status === 404) return [];
    throw err;
  }
}

export async function addCompanyAddress(
  companyId: string,
  data: AddCompanyAddressData
): Promise<CompanyAddress> {
  const res = await apiFetch<{ data: CompanyAddress }>(
    `/api/v1/companies/${companyId}/addresses`,
    { method: "POST", body: JSON.stringify(data) }
  );
  return res.data;
}

export interface CepLookupResult {
  zipcode: string;
  street: string;
  complement?: string;
  district?: string;
  city: string;
  state: string;
}

export async function lookupCep(cep: string): Promise<CepLookupResult | null> {
  const clean = cep.replace(/\D/g, "");
  if (clean.length !== 8) return null;
  try {
    const res = await apiFetch<{ data: CepLookupResult }>(
      `/api/v1/public/cep/${clean}`
    );
    return res.data ?? null;
  } catch {
    return null;
  }
}

// =============================================================================
// Integrações (E25)
// =============================================================================

export interface IntegrationItem {
  id: string;
  kind: string; // "google_calendar" | "outlook" | "smtp" | "slack"
  name: string;
  description: string;
  account?: string;
  status: "connected" | "disconnected" | "pending";
  metadata?: Record<string, string>;
  lastSyncAt?: string;
}

export async function listCompanyIntegrations(companyId: string): Promise<IntegrationItem[]> {
  const res = await apiFetch<{ data: IntegrationItem[] }>(
    `/api/v1/companies/${companyId}/integrations`
  );
  return res.data ?? [];
}

export async function connectIntegration(
  companyId: string,
  kind: string,
  data: { account?: string; metadata?: Record<string, string> } = {}
): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/integrations/${kind}/connect`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function disconnectIntegration(
  companyId: string,
  kind: string
): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/integrations/${kind}/disconnect`, {
    method: "POST",
  });
}

export async function syncCompanyIntegrations(companyId: string): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/integrations/sync`, {
    method: "POST",
  });
}

// =============================================================================
// API Keys (E26)
// =============================================================================

export interface ApiKeyItem {
  id: string;
  name: string;
  prefix: string; // ex.: "hb_live_••••••••••••8f3a"
  scopes: string[];
  status: "active" | "revoked";
  lastUsedAt?: string;
  createdAt: string;
  revokedAt?: string;
}

export interface CreateApiKeyData {
  name: string;
  scopes: string[];
}

export interface CreatedApiKey extends ApiKeyItem {
  /** Chave completa — exibida uma única vez */
  rawKey: string;
}

export async function listCompanyApiKeys(companyId: string): Promise<ApiKeyItem[]> {
  const res = await apiFetch<{ data: ApiKeyItem[] }>(
    `/api/v1/companies/${companyId}/api-keys`
  );
  return res.data;
}

export async function createApiKey(
  companyId: string,
  data: CreateApiKeyData
): Promise<CreatedApiKey> {
  const res = await apiFetch<{ data: CreatedApiKey }>(
    `/api/v1/companies/${companyId}/api-keys`,
    { method: "POST", body: JSON.stringify(data) }
  );
  return res.data;
}

export async function revokeApiKey(
  companyId: string,
  apiKeyId: string
): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/api-keys/${apiKeyId}`, {
    method: "DELETE",
  });
}

// =============================================================================
// Webhooks (E26)
// =============================================================================

export interface WebhookItem {
  id: string;
  url: string;
  events: string[];
  description?: string;
  status: "active" | "paused" | "disabled";
  createdAt: string;
  lastDeliveryAt?: string;
  lastDeliveryStatus?: "success" | "failed";
  secret?: string;
}

export interface CreateWebhookData {
  url: string;
  events: string[];
  description?: string;
}

export async function listCompanyWebhooks(companyId: string): Promise<WebhookItem[]> {
  const res = await apiFetch<{ data: WebhookItem[] }>(
    `/api/v1/companies/${companyId}/webhooks`
  );
  return res.data;
}

export async function createWebhook(
  companyId: string,
  data: CreateWebhookData
): Promise<WebhookItem> {
  const res = await apiFetch<{ data: WebhookItem }>(
    `/api/v1/companies/${companyId}/webhooks`,
    { method: "POST", body: JSON.stringify(data) }
  );
  return res.data;
}

export async function updateWebhook(
  webhookId: string,
  data: Partial<CreateWebhookData> & { status?: WebhookItem["status"] }
): Promise<void> {
  await apiFetch(`/api/v1/webhooks/${webhookId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteWebhook(webhookId: string): Promise<void> {
  await apiFetch(`/api/v1/webhooks/${webhookId}`, { method: "DELETE" });
}

export async function testWebhook(webhookId: string): Promise<void> {
  await apiFetch(`/api/v1/webhooks/${webhookId}/test`, { method: "POST" });
}

// =============================================================================
// Helpers de API keys e webhooks
// =============================================================================

export const API_KEY_SCOPES = [
  "jobs:read",
  "jobs:write",
  "applications:read",
  "applications:write",
  "analytics:read",
] as const;

export const WEBHOOK_EVENTS = [
  "job.published",
  "job.closed",
  "application.created",
  "application.stage_changed",
  "application.rejected",
  "interview.scheduled",
  "offer.sent",
  "offer.accepted",
  "subscription.updated",
  "payment.confirmed",
] as const;

export function apiKeyStatusLabel(status: string): string {
  const map: Record<string, string> = {
    active: "Ativa",
    revoked: "Revogada",
  };
  return map[status] ?? status;
}

export function apiKeyStatusColor(status: string): string {
  switch (status) {
    case "active":
      return "bg-success-bg text-light-on-surface";
    case "revoked":
      return "bg-danger-bg text-light-on-surface";
    default:
      return "bg-light-surface-container text-light-on-surface-variant";
  }
}

export function webhookStatusLabel(status: string): string {
  const map: Record<string, string> = {
    active: "Ativo",
    paused: "Pausado",
    disabled: "Desativado",
  };
  return map[status] ?? status;
}

export function webhookStatusColor(status: string): string {
  switch (status) {
    case "active":
      return "bg-success-bg text-light-on-surface";
    case "paused":
      return "bg-warning-bg text-light-on-surface";
    case "disabled":
      return "bg-light-surface-container text-light-on-surface-variant";
    default:
      return "bg-light-surface-container text-light-on-surface-variant";
  }
}

export function integrationStatusLabel(status: string): string {
  const map: Record<string, string> = {
    connected: "Conectado",
    disconnected: "Não conectado",
    pending: "Pendente",
  };
  return map[status] ?? status;
}

export function integrationStatusColor(status: string): string {
  switch (status) {
    case "connected":
      return "bg-success-bg text-light-on-surface";
    case "pending":
      return "bg-warning-bg text-light-on-surface";
    case "disconnected":
      return "bg-light-surface-container text-light-on-surface-variant";
    default:
      return "bg-light-surface-container text-light-on-surface-variant";
  }
}

export function formatDateTimeBR(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// =============================================================================
// Billing — Planos e Assinatura (E27)
// =============================================================================

export interface PlanItem {
  code: string;
  name: string;
  description: string;
  priceMonthlyCents: number;
  priceAnnualCents?: number;
  maxActiveJobs: number | null; // null = ilimitado
  maxSeats: number;
  maxAiCredits: number;
  features: string[];
  recommended?: boolean;
  current?: boolean;
}

export interface SubscriptionDetail {
  id: string;
  companyId: string;
  planCode: string;
  planName: string;
  status: "trialing" | "active" | "past_due" | "canceled" | "suspended";
  billingCycle: "monthly" | "annual";
  priceCents: number;
  nextChargeAt?: string;
  trialEndsAt?: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  paymentMethod?: {
    kind: "credit_card" | "pix" | "boleto";
    brand?: string;
    last4?: string;
    expiresAt?: string;
  };
}

export interface UsageSummary {
  activeJobs: { used: number; limit: number | null };
  seats: { used: number; limit: number };
  aiCredits: { used: number; limit: number };
}

export interface InvoiceItem {
  id: string;
  number: string;
  competence: string; // "Dezembro 2026"
  issuedAt: string;
  dueAt: string;
  paidAt?: string;
  amountCents: number;
  status: "paid" | "pending" | "overdue" | "canceled" | "refunded";
  paymentMethod: "credit_card" | "pix" | "boleto";
  invoiceUrl?: string;
  receiptUrl?: string;
  nfeNumber?: string;
  nfeUrl?: string;
}

export interface FiscalData {
  legalName: string;
  cnpj: string;
  financeEmail: string;
  municipalRegistration?: string;
}

export interface CheckoutRequest {
  planCode: string;
  billingCycle: "monthly" | "annual";
  paymentMethod: "credit_card" | "pix" | "boleto";
  couponCode?: string;
}

export interface CheckoutResult {
  subscriptionId: string;
  status: string;
  checkoutUrl: string;
  trialEndsAt?: string;
  prorationCreditCents?: number;
  immediateChargeCents?: number;
  nextRenewalAt?: string;
}

interface RawPlanDto {
  id: string;
  code: string;
  audience?: string;
  name: string;
  description?: string | null;
  priceMonthCents: number;
  priceYearCents?: number | null;
  currency?: string;
  limitsJson?: string | null;
  featuresJson?: string | null;
}

function parseJsonValue<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const PLAN_FEATURE_LABELS: Record<string, string> = {
  landing_page: "Landing page de carreiras",
  ats: "ATS completo (vagas e candidaturas)",
  pipeline: "Pipeline Kanban e etapas",
  matching: "Match score e análise de compatibilidade",
  analytics: "Analytics e relatórios exportáveis",
  ai: "Assistente de IA",
  custom_domain: "Domínio próprio",
  api: "API pública",
  webhooks: "Webhooks",
};

export function planFeatureLabel(feature: string): string {
  return PLAN_FEATURE_LABELS[feature] ?? feature;
}

export async function listPlans(): Promise<PlanItem[]> {
  const res = await apiFetch<{ data: RawPlanDto[] }>("/api/v1/plans");
  return (res.data ?? []).map((p) => {
    const limits = parseJsonValue<Record<string, unknown>>(p.limitsJson, {});
    const rawJobs = limits.maxActiveJobs;
    const maxActiveJobs =
      typeof rawJobs === "number" ? (rawJobs < 0 ? null : rawJobs) : null;
    const rawMembers = limits.maxMembers ?? limits.maxSeats;
    const maxSeats = typeof rawMembers === "number" ? rawMembers : 0;
    const rawCredits = limits.aiCredits;
    const maxAiCredits = typeof rawCredits === "number" ? rawCredits : 0;

    const rawFeatures = parseJsonValue<unknown[]>(p.featuresJson, []);
    const features = Array.isArray(rawFeatures)
      ? rawFeatures
          .filter((f): f is string => typeof f === "string")
          .map(planFeatureLabel)
      : [];

    return {
      code: p.code,
      name: p.name,
      description: p.description ?? "",
      priceMonthlyCents: p.priceMonthCents ?? 0,
      priceAnnualCents:
        typeof p.priceYearCents === "number" ? p.priceYearCents : undefined,
      maxActiveJobs,
      maxSeats,
      maxAiCredits,
      features,
      recommended: p.code === "growth",
    };
  });
}

export async function getSubscription(companyId: string): Promise<SubscriptionDetail> {
  const res = await apiFetch<{ data: SubscriptionDetail }>(
    `/api/v1/companies/${companyId}/subscription`
  );
  return res.data;
}

export async function getUsageSummary(companyId: string): Promise<UsageSummary> {
  const res = await apiFetch<{ data: UsageSummary }>(
    `/api/v1/companies/${companyId}/usage`
  );
  return res.data;
}

export async function checkoutSubscription(
  companyId: string,
  data: CheckoutRequest
): Promise<CheckoutResult> {
  const res = await apiFetch<{ data: CheckoutResult }>(
    `/api/v1/companies/${companyId}/subscription/checkout`,
    { method: "POST", body: JSON.stringify(data) }
  );
  return res.data;
}

export async function cancelSubscription(companyId: string): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/subscription/cancel`, {
    method: "POST",
  });
}

export async function reactivateSubscription(companyId: string): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/subscription/reactivate`, {
    method: "POST",
  });
}

export async function listInvoices(companyId: string): Promise<InvoiceItem[]> {
  const res = await apiFetch<{ data: InvoiceItem[] }>(
    `/api/v1/companies/${companyId}/invoices`
  );
  return res.data;
}

export async function getInvoice(invoiceId: string): Promise<InvoiceItem> {
  const res = await apiFetch<{ data: InvoiceItem }>(`/api/v1/invoices/${invoiceId}`);
  return res.data;
}

export async function getFiscalData(companyId: string): Promise<FiscalData> {
  const res = await apiFetch<{ data: FiscalData }>(
    `/api/v1/companies/${companyId}/fiscal-data`
  );
  const data = res.data ?? ({} as Partial<FiscalData>);
  return {
    legalName: data.legalName ?? "",
    cnpj: data.cnpj ?? "",
    financeEmail: data.financeEmail ?? "",
    municipalRegistration: data.municipalRegistration ?? "",
  };
}

export async function updateFiscalData(
  companyId: string,
  data: FiscalData
): Promise<void> {
  await apiFetch(`/api/v1/companies/${companyId}/fiscal-data`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// =============================================================================
// Helpers de Billing
// =============================================================================

export function planPriceLabel(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

export function billingCycleLabel(cycle: string): string {
  return cycle === "annual" ? "Anual (-20%)" : "Mensal";
}

export function subscriptionStatusLabel(status: string): string {
  const map: Record<string, string> = {
    trialing: "Em trial",
    active: "Assinatura ativa",
    past_due: "Pagamento em atraso",
    canceled: "Cancelada",
    suspended: "Suspensa",
  };
  return map[status] ?? status;
}

export function subscriptionStatusColor(status: string): string {
  switch (status) {
    case "active":
      return "bg-success-bg text-light-on-surface";
    case "trialing":
      return "bg-info-bg text-light-on-surface";
    case "past_due":
      return "bg-warning-bg text-light-on-surface";
    case "canceled":
    case "suspended":
      return "bg-danger-bg text-light-on-surface";
    default:
      return "bg-light-surface-container text-light-on-surface-variant";
  }
}

export function invoiceStatusLabel(status: string): string {
  const map: Record<string, string> = {
    paid: "Paga",
    pending: "Pendente",
    overdue: "Vencida",
    canceled: "Cancelada",
    refunded: "Reembolsada",
  };
  return map[status] ?? status;
}

export function invoiceStatusColor(status: string): string {
  switch (status) {
    case "paid":
      return "bg-success-bg text-light-on-surface";
    case "pending":
      return "bg-warning-bg text-light-on-surface";
    case "overdue":
      return "bg-danger-bg text-light-on-surface";
    case "canceled":
    case "refunded":
      return "bg-light-surface-container text-light-on-surface-variant";
    default:
      return "bg-light-surface-container text-light-on-surface-variant";
  }
}

export function paymentMethodLabel(method: string): string {
  const map: Record<string, string> = {
    credit_card: "Cartão",
    pix: "PIX",
    boleto: "Boleto",
  };
  return map[method] ?? method;
}

export function paymentMethodIcon(method: string): string {
  const map: Record<string, string> = {
    credit_card: "credit_card",
    pix: "qr_code_2",
    boleto: "receipt_long",
  };
  return map[method] ?? "credit_card";
}

// =============================================================================
// Webhook Deliveries (E26 — ajuste)
// =============================================================================

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  event: string;
  destination: string;
  httpStatus: number;
  latencyMs: number;
  deliveredAt: string;
  payloadJson?: string;
  success: boolean;
}

export async function listWebhookDeliveries(
  companyId: string,
  params: { webhookId?: string; limit?: number } = {}
): Promise<WebhookDelivery[]> {
  const qs = new URLSearchParams();
  if (params.webhookId) qs.set("webhookId", params.webhookId);
  if (params.limit) qs.set("limit", String(params.limit));
  const query = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiFetch<{ data: WebhookDelivery[] }>(
    `/api/v1/companies/${companyId}/webhooks/deliveries${query}`
  );
  return res.data;
}

export async function replayWebhookDeliveries(
  companyId: string,
  webhookId: string
): Promise<void> {
  await apiFetch(
    `/api/v1/companies/${companyId}/webhooks/${webhookId}/replay`,
    { method: "POST" }
  );
}

// =============================================================================
// Helpers de Webhook Deliveries
// =============================================================================

export function httpStatusColor(status: number): string {
  if (status >= 200 && status < 300) return "bg-success-bg text-light-on-surface";
  if (status >= 400 && status < 500) return "bg-warning-bg text-light-on-surface";
  return "bg-danger-bg text-light-on-surface";
}

export function httpStatusLabel(status: number): string {
  const map: Record<number, string> = {
    200: "200 OK",
    201: "201 Created",
    204: "204 No Content",
    400: "400 Bad Request",
    401: "401 Unauthorized",
    403: "403 Forbidden",
    404: "404 Not Found",
    408: "408 Timeout",
    429: "429 Too Many Requests",
    500: "500 Internal Server Error",
    502: "502 Bad Gateway",
    503: "503 Service Unavailable",
    504: "504 Gateway Timeout",
  };
  return map[status] ?? `${status}`;
}

export function webhookHealthLabel(webhook: WebhookItem): string {
  if (webhook.status !== "active") return webhookStatusLabel(webhook.status);
  if (webhook.lastDeliveryStatus === "failed") return "Atenção · falha recente";
  if (webhook.lastDeliveryStatus === "success") return "Ativo";
  return "Ativo";
}

export function webhookHealthColor(webhook: WebhookItem): string {
  if (webhook.status !== "active") return webhookStatusColor(webhook.status);
  if (webhook.lastDeliveryStatus === "failed") return "bg-warning-bg text-light-on-surface";
  if (webhook.lastDeliveryStatus === "success") return "bg-success-bg text-light-on-surface";
  return "bg-success-bg text-light-on-surface";
}

// =============================================================================
// Página pública da empresa (E19 preview)
// =============================================================================

export interface PublicCompanyPage {
  company: {
    id: string;
    name: string;
    slug: string;
    logoUrl?: string;
    about?: string;
    benefits: string[];
    location?: {
      city?: string;
      state?: string;
      latitude?: number;
      longitude?: number;
    };
  };
  page: {
    headline?: string;
    subheadline?: string;
    sections: unknown[];
    seo: { title?: string; description?: string };
  };
  jobs: {
    id: string;
    title: string;
    slug: string;
    workModel: string;
    contractType: string;
    location?: { city?: string; state?: string };
    salary?: { visible: boolean; minCents?: number; maxCents?: number };
    publishedAt?: string;
  }[];
}

export async function getPublicCompanyPage(slug: string): Promise<PublicCompanyPage> {
  const res = await apiFetch<{ data: PublicCompanyPage }>(
    `/api/v1/public/companies/${slug}`
  );
  return res.data;
}

// =============================================================================
// Helper: landing page blocks (E19)
// =============================================================================

export interface LandingBlockConfig {
  /** Bloco 4: exibir banco de talentos & mapa */
  showTalentPoolAndMap: boolean;
}

const LANDING_CONFIG_KEY = (companyId: string) =>
  `hb_landing_blocks_${companyId}`;

export function loadLandingBlockConfig(companyId: string): LandingBlockConfig {
  try {
    const raw = localStorage.getItem(LANDING_CONFIG_KEY(companyId));
    if (!raw) return { showTalentPoolAndMap: true };
    const parsed = JSON.parse(raw);
    return {
      showTalentPoolAndMap:
        typeof parsed.showTalentPoolAndMap === "boolean"
          ? parsed.showTalentPoolAndMap
          : true,
    };
  } catch {
    return { showTalentPoolAndMap: true };
  }
}

export function saveLandingBlockConfig(
  companyId: string,
  config: LandingBlockConfig
): void {
  try {
    localStorage.setItem(LANDING_CONFIG_KEY(companyId), JSON.stringify(config));
  } catch {
    // ignore
  }
}

// =============================================================================
// Helper: seções da landing page persistidas em sectionsJson (E19)
// =============================================================================

export interface LandingSectionConfig {
  type: string;
  enabled: boolean;
}

export const LANDING_TALENT_POOL_SECTION = "talent_pool_map";

export function parseLandingSections(
  sectionsJson?: string | null
): LandingSectionConfig[] {
  const parsed = parseJsonValue<unknown>(sectionsJson, []);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter(
      (s): s is Record<string, unknown> => typeof s === "object" && s !== null
    )
    .map((s) => ({
      type: typeof s.type === "string" ? s.type : "",
      enabled: s.enabled !== false,
    }))
    .filter((s) => s.type !== "");
}

export function isLandingSectionEnabled(
  sectionsJson: string | null | undefined,
  type: string,
  fallback = true
): boolean {
  const sections = parseLandingSections(sectionsJson);
  const found = sections.find((s) => s.type === type);
  return found ? found.enabled : fallback;
}

export function withLandingSection(
  sectionsJson: string | null | undefined,
  type: string,
  enabled: boolean
): string {
  const sections = parseLandingSections(sectionsJson);
  const idx = sections.findIndex((s) => s.type === type);
  let next: LandingSectionConfig[];
  if (idx >= 0) {
    next = sections.map((s, i) => (i === idx ? { ...s, enabled } : s));
  } else {
    next = [...sections, { type, enabled }];
  }
  return JSON.stringify(next);
}

// =============================================================================
// IA (E29)
// =============================================================================

export interface AiGenerationResult {
  artifactId: string;
  status: string;
  content: string;
  provider?: string;
  inputTokens?: number;
  outputTokens?: number;
  costUsd?: number;
}

export interface AiUsageByFeature {
  feature: string;
  used: number;
  remaining: number;
}

export interface AiUsage {
  creditsUsedToday: number;
  creditsRemaining: number;
  byFeature: AiUsageByFeature[];
}

export async function generateJobDescription(data: {
  title: string;
  area?: string;
  seniority: string;
  workModel: string;
  skills: string[];
  tone?: string;
  language?: string;
}): Promise<AiGenerationResult> {
  const res = await apiFetch<{ data: AiGenerationResult }>(
    "/api/v1/ai/job-description",
    { method: "POST", body: JSON.stringify(data) }
  );
  return res.data;
}

export async function generateScreeningQuestions(data: {
  jobTitle: string;
  skills: string[];
}): Promise<AiGenerationResult> {
  const res = await apiFetch<{ data: AiGenerationResult }>(
    "/api/v1/ai/screening-questions",
    { method: "POST", body: JSON.stringify(data) }
  );
  return res.data;
}

export async function generateCandidateSummary(data: {
  candidateId: string;
  jobDescription?: string;
}): Promise<AiGenerationResult> {
  const res = await apiFetch<{ data: AiGenerationResult }>(
    "/api/v1/ai/candidate-summary",
    { method: "POST", body: JSON.stringify(data) }
  );
  return res.data;
}

export async function generateInterviewKit(data: {
  jobTitle: string;
  candidateSummary?: string;
}): Promise<AiGenerationResult> {
  const res = await apiFetch<{ data: AiGenerationResult }>(
    "/api/v1/ai/interview-kit",
    { method: "POST", body: JSON.stringify(data) }
  );
  return res.data;
}

export async function getAiUsage(): Promise<AiUsage> {
  const res = await apiFetch<{ data: AiUsage }>("/api/v1/ai/usage");
  return {
    creditsUsedToday: res.data?.creditsUsedToday ?? 0,
    creditsRemaining: res.data?.creditsRemaining ?? 0,
    byFeature: res.data?.byFeature ?? [],
  };
}

export function aiFeatureLabel(feature: string): string {
  const map: Record<string, string> = {
    jobdescription: "Descrição de vaga",
    job_description: "Descrição de vaga",
    screeningquestions: "Perguntas de triagem",
    screening_questions: "Perguntas de triagem",
    resumeanalysis: "Análise de currículo",
    resume_analysis: "Análise de currículo",
    resumeanalysiswithai: "Análise de currículo",
    matchexplanation: "Explicação de match",
    match_explanation: "Explicação de match",
    candidatesummary: "Resumo de candidato",
    candidate_summary: "Resumo de candidato",
    interviewkit: "Kit de entrevista",
    interview_kit: "Kit de entrevista",
    coverletter: "Carta de apresentação",
    cover_letter: "Carta de apresentação",
    biascheck: "Checagem de viés",
    bias_check: "Checagem de viés",
  };
  return map[feature] ?? feature;
}

// =============================================================================
// Helpers de candidatura (E13)
// =============================================================================

export function applicationEventLabel(type: string): string {
  const map: Record<string, string> = {
    created: "Candidatura recebida",
    applied: "Candidatura recebida",
    stage_changed: "Etapa alterada",
    status_changed: "Status alterado",
    moved: "Movida de etapa",
    note_added: "Nota adicionada",
    rejected: "Candidatura reprovada",
    withdrawn: "Candidatura retirada",
    hired: "Candidato contratado",
    interview_scheduled: "Entrevista agendada",
    interview_cancelled: "Entrevista cancelada",
    interview_completed: "Entrevista concluída",
    offer_created: "Proposta criada",
    offer_sent: "Proposta enviada",
    offer_accepted: "Proposta aceita",
    offer_declined: "Proposta recusada",
    talent_pool_added: "Adicionado ao banco de talentos",
  };
  return map[type] ?? type;
}

export interface MatchBreakdownItem {
  label: string;
  score?: number;
  detail?: string;
}

/**
 * Converte o JSON de breakdown de match (formato variável) em itens
 * estruturados para exibição. Nunca lança exceção.
 */
export function parseMatchBreakdown(raw?: string | null): MatchBreakdownItem[] {
  const parsed = parseJsonValue<unknown>(raw, null);
  if (parsed === null) return [];
  const items: MatchBreakdownItem[] = [];

  const pushEntry = (key: string, value: unknown) => {
    if (typeof value === "number") {
      items.push({ label: prettyKey(key), score: value });
    } else if (typeof value === "boolean") {
      items.push({ label: prettyKey(key), detail: value ? "Sim" : "Não" });
    } else if (typeof value === "string") {
      items.push({ label: prettyKey(key), detail: value });
    } else if (Array.isArray(value)) {
      items.push({
        label: prettyKey(key),
        detail: value
          .map((v) =>
            typeof v === "string"
              ? v
              : typeof v === "object" && v !== null
                ? formatBreakdownObject(v as Record<string, unknown>)
                : String(v)
          )
          .join("; "),
      });
    } else if (typeof value === "object" && value !== null) {
      const obj = value as Record<string, unknown>;
      const score = pickNumber(obj, ["score", "value", "percentage", "percent", "points"]);
      const detail = formatBreakdownObject(obj);
      if (Object.keys(obj).some((k) => ["score", "value", "percentage", "percent", "points"].includes(k))) {
        items.push({ label: prettyKey(key), score, detail: detail || undefined });
      } else {
        for (const [childKey, childValue] of Object.entries(obj)) {
          pushEntry(childKey, childValue);
        }
      }
    }
  };

  if (Array.isArray(parsed)) {
    for (const entry of parsed) {
      if (typeof entry === "object" && entry !== null) {
        const obj = entry as Record<string, unknown>;
        const label =
          (typeof obj.label === "string" && obj.label) ||
          (typeof obj.name === "string" && obj.name) ||
          (typeof obj.category === "string" && obj.category) ||
          (typeof obj.criterion === "string" && obj.criterion) ||
          "Critério";
        const score = pickNumber(obj, ["score", "value", "percentage", "percent", "points"]);
        const detail =
          (typeof obj.detail === "string" && obj.detail) ||
          (typeof obj.reason === "string" && obj.reason) ||
          (typeof obj.description === "string" && obj.description) ||
          undefined;
        items.push({ label, score, detail });
      }
    }
    return items;
  }

  if (typeof parsed === "object" && parsed !== null) {
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      pushEntry(key, value);
    }
  }
  return items;
}

function pickNumber(obj: Record<string, unknown>, keys: string[]): number | undefined {
  for (const k of keys) {
    if (typeof obj[k] === "number") return obj[k] as number;
  }
  return undefined;
}

function formatBreakdownObject(obj: Record<string, unknown>): string {
  const skip = new Set(["score", "value", "percentage", "percent", "points", "label", "name", "category", "criterion"]);
  return Object.entries(obj)
    .filter(([k, v]) => !skip.has(k) && (typeof v === "string" || typeof v === "number" || typeof v === "boolean"))
    .map(([k, v]) => `${prettyKey(k)}: ${String(v)}`)
    .join(", ");
}

function prettyKey(key: string): string {
  const map: Record<string, string> = {
    skills: "Competências técnicas",
    skill: "Competência",
    experience: "Experiência",
    seniority: "Senioridade",
    education: "Escolaridade",
    location: "Localização",
    salary: "Pretensão salarial",
    languages: "Idiomas",
    matched: "Itens atendidos",
    missing: "Itens faltantes",
    required: "Requisitos obrigatórios",
    desirable: "Requisitos desejáveis",
    weights: "Pesos",
    overall: "Pontuação geral",
    total: "Total",
  };
  if (map[key]) return map[key];
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}