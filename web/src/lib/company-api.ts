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