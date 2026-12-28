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

export async function listCompanyOffers(companyId: string): Promise<OfferItem[]> {
  const res = await apiFetch<{ data: OfferItem[] }>(`/api/v1/companies/${companyId}/offers`);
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
// Integrações (E25) — TODO: substituir mocks por endpoints reais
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

// TODO: substituir por GET /api/v1/companies/{id}/integrations quando o backend expor
export async function listCompanyIntegrations(companyId: string): Promise<IntegrationItem[]> {
  void companyId;
  // Mock temporário - reflete o protótipo E25
  return [
    {
      id: "google_calendar",
      kind: "google_calendar",
      name: "Google Calendar & Meet",
      description:
        "Leitura bidirecional de disponibilidade para 14 entrevistadores e criação automática de sala do Google Meet ao confirmar horário.",
      account: "agenda@acmetecnologia.com.br",
      status: "connected",
      metadata: { linkedCalendars: "14 agendas vinculadas" },
      lastSyncAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
    },
    {
      id: "outlook",
      kind: "outlook",
      name: "Microsoft Outlook & Teams",
      description:
        "Permita que gestores com conta Microsoft sincronizem horários livres e gerem links do Teams automaticamente.",
      account: "Microsoft 365 corporativo",
      status: "disconnected",
      metadata: { auth: "OAuth 2.0 seguro" },
    },
    {
      id: "smtp",
      kind: "smtp",
      name: "Domínio de E-mail Próprio (SMTP)",
      description:
        "Convites de entrevista, feedbacks e cartas-proposta são enviados com o domínio oficial da empresa (SPF e DKIM válidos).",
      account: "recrutamento@acmetecnologia.com.br",
      status: "connected",
      metadata: { deliveryRate: "Taxa de entrega: 99,4%" },
    },
    {
      id: "slack",
      kind: "slack",
      name: "Slack Workspace",
      description:
        "Notifica recrutadores e líderes sobre novos candidatos com score acima de 85%, scorecards pendentes e alertas de SLA.",
      account: "Canal #recrutamento-tech",
      status: "connected",
      metadata: { channels: "3 canais configurados" },
    },
  ];
}

// TODO: substituir por POST /api/v1/companies/{id}/integrations/{kind}/connect
export async function connectIntegration(
  _companyId: string,
  _kind: string
): Promise<void> {
  void _companyId;
  void _kind;
  // Mock - apenas simula sucesso
  await new Promise((r) => setTimeout(r, 300));
}

// TODO: substituir por POST /api/v1/companies/{id}/integrations/{kind}/disconnect
export async function disconnectIntegration(
  _companyId: string,
  _kind: string
): Promise<void> {
  void _companyId;
  void _kind;
  await new Promise((r) => setTimeout(r, 300));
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

export async function listPlans(): Promise<PlanItem[]> {
  const res = await apiFetch<{ data: PlanItem[] }>("/api/v1/plans");
  return res.data;
}

export async function getSubscription(companyId: string): Promise<SubscriptionDetail> {
  const res = await apiFetch<{ data: SubscriptionDetail }>(
    `/api/v1/companies/${companyId}/subscription`
  );
  return res.data;
}

export async function getUsageSummary(companyId: string): Promise<UsageSummary> {
  // TODO: substituir por GET /companies/{id}/usage quando o backend expor.
  // Fallback: derive do dashboard + members + credits.
  const [dashboard, members] = await Promise.all([
    getCompanyDashboard(companyId).catch(() => null),
    listCompanyMembers(companyId).catch(() => []),
  ]);
  return {
    activeJobs: {
      used: dashboard?.jobs.active ?? 0,
      limit: null,
    },
    seats: {
      used: members.length,
      limit: 10,
    },
    aiCredits: {
      used: dashboard?.aiCredits.used ?? 0,
      limit: dashboard?.aiCredits.limit ?? 3000,
    },
  };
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
  // TODO: substituir por GET /companies/{id}/fiscal-data quando o backend expor.
  // Fallback: usa dados da empresa + localStorage.
  const company = await getCompany(companyId).catch(() => null);
  let stored: Partial<FiscalData> = {};
  try {
    const raw = localStorage.getItem(`hb_fiscal_${companyId}`);
    if (raw) stored = JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    legalName: stored.legalName ?? company?.legalName ?? "",
    cnpj: stored.cnpj ?? company?.cnpj ?? "",
    financeEmail: stored.financeEmail ?? company?.email ?? "",
    municipalRegistration: stored.municipalRegistration ?? "",
  };
}

export async function updateFiscalData(
  companyId: string,
  data: FiscalData
): Promise<void> {
  // TODO: substituir por PATCH /companies/{id}/fiscal-data quando o backend expor.
  localStorage.setItem(`hb_fiscal_${companyId}`, JSON.stringify(data));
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