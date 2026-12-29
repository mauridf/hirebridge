import { apiFetch, API_URL, getApiToken } from "./api";

export interface CandidateProfile {
  userId: string;
  headline?: string;
  summary?: string;
  birthDate?: string;
  pronouns?: string;
  zipcode?: string;
  street?: string;
  number?: string;
  complement?: string;
  district?: string;
  city?: string;
  state?: string;
  country?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  websiteUrl?: string;
  desiredRole?: string;
  desiredSeniority?: string;
  desiredSalaryCents?: number;
  availability?: string;
  willingToRelocate: boolean;
  visibility: string;
  completeness: number;
  atsScore?: number;
  isPcd: boolean;
  experiences: ExperienceDto[];
  education: EducationDto[];
  skills: SkillDto[];
  languages: LanguageDto[];
  certifications: CertificationDto[];
  projects: ProjectDto[];
  preferences?: PreferenceDto | null;
}

export interface ExperienceDto {
  id: string;
  companyName: string;
  title: string;
  employmentType?: string;
  location?: string;
  workModel?: string;
  startDate: string;
  endDate?: string;
  isCurrent: boolean;
  description?: string;
  achievementsJson: string;
  skills: string[];
  sortOrder: number;
}

export interface EducationDto {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  level: string;
  startYear?: number;
  endYear?: number;
  status: string;
  description?: string;
}

export interface SkillDto {
  skillId: string;
  name: string;
  level: string;
  yearsExperience?: number;
  evidence?: string;
}

export interface LanguageDto {
  id: string;
  language: string;
  proficiency: string;
}

export interface CertificationDto {
  id: string;
  name: string;
  issuer?: string;
  issueDate?: string;
  expiryDate?: string;
  credentialUrl?: string;
}

export interface ProjectDto {
  id: string;
  name: string;
  description?: string;
  url?: string;
  stack: string[];
  startDate?: string;
  endDate?: string;
}

export interface PreferenceDto {
  desiredTitles: string[];
  desiredLocations: string[];
  desiredWorkModels: string[];
  desiredContracts: string[];
  desiredIndustries: string[];
  minSalaryCents?: number;
  availability?: string;
  relocate: boolean;
}

export async function getProfile(): Promise<CandidateProfile> {
  const res = await apiFetch<{ data: CandidateProfile }>("/api/v1/candidates/me/profile");
  return res.data;
}

export async function updatePersonalData(data: {
  headline?: string;
  summary?: string;
  birthDate?: string;
  pronouns?: string;
  zipcode?: string;
  street?: string;
  number?: string;
  complement?: string;
  district?: string;
  city?: string;
  state?: string;
  country?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  websiteUrl?: string;
}): Promise<void> {
  await apiFetch("/api/v1/candidates/me/profile", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function updatePreferences(data: {
  desiredRole?: string;
  desiredSeniority?: string;
  desiredSalaryCents?: number;
  availability?: string;
  willingToRelocate: boolean;
}): Promise<void> {
  await apiFetch("/api/v1/candidates/me/preferences", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function setVisibility(visibility: string): Promise<void> {
  await apiFetch("/api/v1/candidates/me/visibility", {
    method: "PATCH",
    body: JSON.stringify({ visibility }),
  });
}

export async function createExperience(data: {
  companyName: string;
  title: string;
  employmentType?: string;
  location?: string;
  workModel?: string;
  startDate: string;
  endDate?: string;
  isCurrent: boolean;
  description?: string;
  achievementsJson?: string;
  skills?: string[];
  sortOrder: number;
}): Promise<string> {
  const res = await apiFetch<{ data: { id: string } }>("/api/v1/candidates/me/experiences", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data.id;
}

export async function updateExperience(id: string, data: {
  companyName: string;
  title: string;
  employmentType?: string;
  location?: string;
  workModel?: string;
  startDate: string;
  endDate?: string;
  isCurrent: boolean;
  description?: string;
  achievementsJson?: string;
  skills?: string[];
  sortOrder: number;
}): Promise<void> {
  await apiFetch(`/api/v1/candidates/me/experiences/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteExperience(id: string): Promise<void> {
  await apiFetch(`/api/v1/candidates/me/experiences/${id}`, { method: "DELETE" });
}

export async function createEducation(data: {
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  level: string;
  startYear?: number;
  endYear?: number;
  status: string;
  description?: string;
}): Promise<string> {
  const res = await apiFetch<{ data: { id: string } }>("/api/v1/candidates/me/education", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data.id;
}

export async function updateEducation(id: string, data: {
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  level: string;
  startYear?: number;
  endYear?: number;
  status: string;
  description?: string;
}): Promise<void> {
  await apiFetch(`/api/v1/candidates/me/education/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteEducation(id: string): Promise<void> {
  await apiFetch(`/api/v1/candidates/me/education/${id}`, { method: "DELETE" });
}

export async function setSkills(skills: { skillId: string; level: string; yearsExperience?: number; evidence?: string }[]): Promise<void> {
  await apiFetch("/api/v1/candidates/me/skills", {
    method: "PUT",
    body: JSON.stringify({ skills }),
  });
}

export async function setLanguages(languages: { language: string; proficiency: string }[]): Promise<void> {
  await apiFetch("/api/v1/candidates/me/languages", {
    method: "PUT",
    body: JSON.stringify({ languages }),
  });
}

export async function createCertification(data: { name: string; issuer?: string; issueDate?: string; expiryDate?: string; credentialUrl?: string }): Promise<string> {
  const res = await apiFetch<{ data: { id: string } }>("/api/v1/candidates/me/certifications", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data.id;
}

export async function deleteCertification(id: string): Promise<void> {
  await apiFetch(`/api/v1/candidates/me/certifications/${id}`, { method: "DELETE" });
}

export async function createProject(data: { name: string; description?: string; url?: string; stack?: string[]; startDate?: string; endDate?: string }): Promise<string> {
  const res = await apiFetch<{ data: { id: string } }>("/api/v1/candidates/me/projects", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data.id;
}

export async function deleteProject(id: string): Promise<void> {
  await apiFetch(`/api/v1/candidates/me/projects/${id}`, { method: "DELETE" });
}

export async function setCandidatePreference(data: PreferenceDto): Promise<void> {
  await apiFetch("/api/v1/candidates/me/candidate-preferences", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function recalculateCompleteness(): Promise<number> {
  const res = await apiFetch<{ data: { completeness: number } }>("/api/v1/candidates/me/recalculate-completeness", {
    method: "POST",
  });
  return res.data.completeness;
}

export async function searchSkills(q: string): Promise<{ id: string; name: string; slug: string; category?: string }[]> {
  const res = await apiFetch<{ data: { id: string; name: string; slug: string; category?: string }[] }>(
    `/api/v1/skills?q=${encodeURIComponent(q)}`
  );
  return res.data;
}

export function formatDateBR(date?: string): string {
  if (!date) return "";
  const [y, m] = date.split("-");
  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${months[Number(m) - 1]} ${y}`;
}

export function formatSalaryCents(cents?: number): string {
  if (!cents) return "";
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

export function parseSalaryToCents(value: string): number | undefined {
  const digits = value.replace(/\D/g, "");
  if (!digits) return undefined;
  return Number(digits) * 100;
}

// =============================================================================
// Currículos (E12 — endpoints /resumes/*)
// =============================================================================

export interface ResumeListItem {
  id: string;
  name: string;
  template: string;
  targetJobId?: string;
  status: string;
  atsScore?: number;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
  templateName?: string;
  pages?: number;
  usedInApplications?: number;
  sentToCompany?: string;
  pendingSuggestions?: number;
}

export interface ResumeDetail extends ResumeListItem {
  contentJson: string;
  atsReportJson?: string;
  pdfFileId?: string;
  docxFileId?: string;
}

export type AtsDimensionValue = number | { score: number; weight?: number };

export interface AtsAnalysis {
  score: number;
  band: string;
  dimensions: {
    parseability: AtsDimensionValue;
    keywords: AtsDimensionValue;
    experience: AtsDimensionValue;
    formatting: AtsDimensionValue;
    completeness: AtsDimensionValue;
  };
  issues: { code: string; severity: string; message: string; suggestion?: string }[];
  matchedKeywords?: string[];
  missingKeywords?: string[];
  readability?: unknown;
}

/** Extrai a pontuação de uma dimensão ATS (aceita número puro ou `{ score }`). */
export function atsDimensionScore(dim: AtsDimensionValue | undefined): number {
  if (typeof dim === "number") return dim;
  return dim?.score ?? 0;
}

export interface ResumeContentHeader {
  fullName?: string;
  headline?: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
}

export interface ResumeContentExperience {
  companyName?: string;
  title?: string;
  employmentType?: string;
  location?: string;
  workModel?: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  description?: string;
  achievements?: string[];
  skills?: string[];
}

export interface ResumeContentEducation {
  institution?: string;
  degree?: string;
  fieldOfStudy?: string;
  level?: string;
  startYear?: number;
  endYear?: number;
  status?: string;
  description?: string;
}

export interface ResumeContentSkill {
  name?: string;
  level?: string;
  yearsExperience?: number;
}

export interface ResumeContentLanguage {
  language?: string;
  proficiency?: string;
}

export interface ResumeContentCertification {
  name?: string;
  issuer?: string;
  issueDate?: string;
  expiryDate?: string;
  credentialUrl?: string;
}

export interface ResumeContentProject {
  name?: string;
  description?: string;
  url?: string;
  stack?: string[];
  startDate?: string;
  endDate?: string;
}

export interface ResumeContent {
  header?: ResumeContentHeader;
  summary?: string;
  experiences?: ResumeContentExperience[];
  education?: ResumeContentEducation[];
  skills?: ResumeContentSkill[];
  languages?: ResumeContentLanguage[];
  certifications?: ResumeContentCertification[];
  projects?: ResumeContentProject[];
}

/** Faz o parse seguro do contentJson de um currículo, normalizando listas ausentes. */
export function parseResumeContent(json?: string): ResumeContent {
  if (!json) return {};
  try {
    const raw = JSON.parse(json) as ResumeContent | null;
    if (!raw || typeof raw !== "object") return {};
    return {
      header: raw.header ?? {},
      summary: raw.summary ?? "",
      experiences: Array.isArray(raw.experiences) ? raw.experiences : [],
      education: Array.isArray(raw.education) ? raw.education : [],
      skills: Array.isArray(raw.skills) ? raw.skills : [],
      languages: Array.isArray(raw.languages) ? raw.languages : [],
      certifications: Array.isArray(raw.certifications) ? raw.certifications : [],
      projects: Array.isArray(raw.projects) ? raw.projects : [],
    };
  } catch {
    return {};
  }
}

export const RESUME_TEMPLATE_NAMES: Record<string, string> = {
  classic: "Clássico ATS",
  tech: "Moderno Tech",
  executive: "Executivo Enxuto",
};

export function resumeTemplateName(template: string, fallback?: string): string {
  return fallback ?? RESUME_TEMPLATE_NAMES[template] ?? template;
}

export async function listResumes(): Promise<ResumeListItem[]> {
  const res = await apiFetch<{ data: ResumeListItem[] }>("/api/v1/candidates/me/resumes");
  return res.data;
}

export async function getResume(id: string): Promise<ResumeDetail> {
  const res = await apiFetch<{ data: ResumeDetail }>(`/api/v1/resumes/${id}`);
  return res.data;
}

export async function createResume(data: {
  name: string;
  template: string;
  targetJobId?: string;
  contentJson: string;
}): Promise<string> {
  const res = await apiFetch<{ data: { id: string } }>("/api/v1/candidates/me/resumes", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data.id;
}

export async function updateResume(
  id: string,
  data: { name: string; template: string; targetJobId?: string; contentJson: string }
): Promise<void> {
  await apiFetch(`/api/v1/resumes/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteResume(id: string): Promise<void> {
  await apiFetch(`/api/v1/resumes/${id}`, { method: "DELETE" });
}

export async function generateResume(id: string, formats: string[]): Promise<void> {
  await apiFetch(`/api/v1/resumes/${id}/generate`, {
    method: "POST",
    body: JSON.stringify({ formats }),
  });
}

export type ResumeDownloadFormat = "pdf" | "docx";

/**
 * Baixa os bytes de um currículo gerado (`GET /api/v1/resumes/{id}/download`).
 * Usa fetch direto porque `apiFetch` faz parse de JSON e aqui precisamos do Blob.
 */
export async function downloadResume(id: string, format: ResumeDownloadFormat): Promise<Blob> {
  const url = `${API_URL}/api/v1/resumes/${id}/download?format=${format}`;

  const execute = (token: string | null) =>
    fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      credentials: "include",
    });

  let response = await execute(getApiToken());

  if (response.status === 401) {
    try {
      const refresh = await fetch("/api/auth/refresh", { method: "POST" });
      if (refresh.ok) {
        const data = (await refresh.json()) as { accessToken?: string };
        if (data.accessToken) {
          response = await execute(data.accessToken);
        }
      }
    } catch {
      // mantém a resposta 401 original
    }
  }

  if (!response.ok) {
    let detail = "Não foi possível baixar o arquivo.";
    try {
      const body = (await response.json()) as { detail?: string; title?: string };
      detail = body.detail ?? body.title ?? detail;
    } catch {
      // corpo não-JSON
    }
    throw new Error(detail);
  }

  return response.blob();
}

/** Dispara o download de um Blob no navegador. */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export async function duplicateResume(id: string): Promise<string> {
  const res = await apiFetch<{ data: { id: string } }>(`/api/v1/resumes/${id}/duplicate`, {
    method: "POST",
  });
  return res.data.id;
}

export async function analyzeResumeAts(id: string, jobId?: string): Promise<AtsAnalysis> {
  const res = await apiFetch<{ data: AtsAnalysis }>(`/api/v1/resumes/${id}/ats-analysis`, {
    method: "POST",
    body: JSON.stringify({ jobId }),
  });
  return res.data;
}

export async function resumeTemplates(): Promise<{ id: string; name: string; description: string }[]> {
  const res = await apiFetch<{ data: { id: string; name: string; description: string }[] }>("/api/v1/resumes/templates");
  return res.data;
}

// =============================================================================
// Candidaturas (E13 — endpoints /candidates/me/applications)
// =============================================================================

export interface ApplicationListItem {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  companySlug: string;
  jobSlug?: string;
  status: string;
  stageName?: string;
  appliedAt: string;
  lastStageAt?: string;
  matchScore?: number;
  nextStep?: string;
  resumeName?: string;
}

export interface ApplicationTimelineEvent {
  type: string;
  at: string;
  actor?: string;
  note?: string;
  fromStatus?: string;
  toStatus?: string;
  referenceId?: string;
  referenceType?: string;
}

export interface ApplicationDetail extends ApplicationListItem {
  jobSlug?: string;
  timeline: ApplicationTimelineEvent[];
  matchScore?: number;
  resumeId?: string;
  resumeName?: string;
}

export async function listApplications(): Promise<ApplicationListItem[]> {
  const res = await apiFetch<{ data: ApplicationListItem[] }>("/api/v1/candidates/me/applications");
  return res.data;
}

export async function getApplication(id: string): Promise<ApplicationDetail> {
  const res = await apiFetch<{ data: ApplicationDetail }>(`/api/v1/applications/${id}`);
  return res.data;
}

export async function withdrawApplication(id: string): Promise<void> {
  await apiFetch(`/api/v1/applications/${id}/withdraw`, { method: "POST" });
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    received: "Recebida",
    screening: "Em triagem",
    interview: "Entrevista",
    offer: "Proposta",
    hired: "Contratado",
    rejected: "Não selecionado",
    withdrawn: "Desistência",
    talent_pool: "Banco de talentos",
  };
  return map[status] ?? status;
}

export function statusColor(status: string): string {
  switch (status) {
    case "hired": return "bg-success-bg text-light-on-surface";
    case "rejected": return "bg-danger-bg text-light-on-surface";
    case "offer": return "bg-light-primary-container text-light-on-primary-container";
    case "interview": return "bg-info-bg text-light-on-surface";
    case "withdrawn": return "bg-light-surface-container text-light-on-surface-variant";
    default: return "bg-light-primary-container text-light-on-primary-container";
  }
}

// =============================================================================
// Oportunidades (E16 — matching, vagas salvas, alertas)
// =============================================================================

export interface SavedJobItem {
  id: string;
  jobId: string;
  jobSlug?: string;
  title: string;
  companyName: string;
  companySlug: string;
  city?: string;
  state?: string;
  workModel: string;
  contractType: string;
  salaryMinCents?: number;
  salaryMaxCents?: number;
  salaryVisible: boolean;
  matchScore?: number;
  expiresAt?: string;
  savedAt: string;
}

export interface RecommendedJobItem {
  id: string;
  jobSlug?: string;
  title: string;
  companyName: string;
  companySlug: string;
  city?: string;
  state?: string;
  workModel: string;
  contractType: string;
  salaryMinCents?: number;
  salaryMaxCents?: number;
  salaryVisible: boolean;
  matchScore: number;
  reasons: string[];
  attention: string[];
}

export interface MatchBreakdown {
  skills: { score: number; met: number; total: number };
  experience: { score: number };
  education: { score: number };
  location: { score: number };
  salary: { score: number };
  languages: { score: number };
}

export interface MatchExplainItem {
  jobId: string;
  jobSlug?: string;
  jobTitle: string;
  companyName: string;
  companySlug: string;
  city?: string;
  state?: string;
  workModel: string;
  contractType: string;
  salaryMinCents?: number;
  salaryMaxCents?: number;
  salaryVisible: boolean;
  score: number;
  hardFiltersPassed: boolean;
  breakdown: MatchBreakdown;
  highlights: string[];
  gaps: string[];
  suggestion?: string;
}

export interface JobAlertItem {
  id: string;
  name: string;
  filters: Record<string, unknown>;
  frequency: "instant" | "daily" | "weekly";
  isActive: boolean;
  lastSentAt?: string;
  createdAt: string;
}

export async function listSavedJobs(): Promise<SavedJobItem[]> {
  const res = await apiFetch<{ data: SavedJobItem[] }>("/api/v1/candidates/me/saved-jobs");
  return res.data;
}

export async function unsaveJob(jobId: string): Promise<void> {
  await apiFetch(`/api/v1/candidates/me/saved-jobs/${jobId}`, { method: "DELETE" });
}

export async function saveJob(jobId: string): Promise<void> {
  await apiFetch(`/api/v1/candidates/me/saved-jobs/${jobId}`, { method: "POST" });
}

export async function listRecommendedJobs(): Promise<RecommendedJobItem[]> {
  const res = await apiFetch<{ data: RecommendedJobItem[] }>("/api/v1/candidates/me/recommendations");
  return res.data;
}

export async function listMatches(): Promise<MatchExplainItem[]> {
  const res = await apiFetch<{ data: MatchExplainItem[] }>("/api/v1/candidates/me/matches");
  return res.data;
}

export async function listJobAlerts(): Promise<JobAlertItem[]> {
  const res = await apiFetch<{ data: JobAlertItem[] }>("/api/v1/candidates/me/job-alerts");
  return res.data;
}

export async function createJobAlert(data: {
  name: string;
  filters: Record<string, unknown>;
  frequency: "instant" | "daily" | "weekly";
}): Promise<string> {
  const res = await apiFetch<{ data: { id: string } }>("/api/v1/candidates/me/job-alerts", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data.id;
}

export async function toggleJobAlert(id: string, isActive: boolean): Promise<void> {
  await updateJobAlert(id, { isActive });
}

export async function updateJobAlert(
  id: string,
  data: {
    isActive?: boolean;
    name?: string;
    frequency?: "instant" | "daily" | "weekly";
    filters?: Record<string, unknown>;
  }
): Promise<void> {
  await apiFetch(`/api/v1/candidates/me/job-alerts/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteJobAlert(id: string): Promise<void> {
  await apiFetch(`/api/v1/candidates/me/job-alerts/${id}`, { method: "DELETE" });
}

// =============================================================================
// Entrevistas (E15 — endpoints /candidates/me/interviews)
// =============================================================================

export interface InterviewItem {
  id: string;
  applicationId: string;
  jobTitle: string;
  companyName: string;
  title: string;
  kind: string;
  scheduledAt: string;
  durationMin: number;
  modality: string;
  meetingUrl?: string;
  status: string;
  interviewers: string[];
}

export async function listInterviews(): Promise<InterviewItem[]> {
  const res = await apiFetch<{ data: InterviewItem[] }>("/api/v1/candidates/me/interviews");
  return res.data;
}

// =============================================================================
// Propostas (E15 — endpoints /candidates/me/offers)
// =============================================================================

export interface OfferListItem {
  id: string;
  applicationId: string;
  jobTitle: string;
  companyName: string;
  companyInitials: string;
  salaryCents: number;
  currency: string;
  contractType: string;
  startDate?: string;
  expiresAt: string;
  status: string;
  sentAt: string;
}

export interface OfferDetail extends OfferListItem {
  title: string;
  benefits: { name: string; description?: string }[];
  message?: string;
  workModel?: string;
  location?: string;
  respondedAt?: string;
}

export async function listOffers(): Promise<OfferListItem[]> {
  const res = await apiFetch<{ data: OfferListItem[] }>("/api/v1/candidates/me/offers");
  return res.data;
}

export async function getOffer(id: string): Promise<OfferDetail> {
  const res = await apiFetch<{ data: OfferDetail }>(`/api/v1/offers/${id}`);
  return res.data;
}

export async function acceptOffer(id: string): Promise<void> {
  await apiFetch(`/api/v1/offers/${id}/accept`, { method: "POST", body: JSON.stringify({ confirm: true }) });
}

export async function declineOffer(id: string, reason?: string): Promise<void> {
  await apiFetch(`/api/v1/offers/${id}/decline`, { method: "POST", body: JSON.stringify({ reason }) });
}

export function offerStatusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: "Rascunho",
    sent: "Aguardando resposta",
    accepted: "Aceita",
    declined: "Recusada",
    expired: "Expirada",
    canceled: "Cancelada",
  };
  return map[status] ?? status;
}

export function offerStatusColor(status: string): string {
  switch (status) {
    case "accepted": return "bg-success-bg text-light-on-surface";
    case "declined": return "bg-light-surface-container text-light-on-surface-variant";
    case "expired": return "bg-warning-bg text-light-on-surface";
    case "sent": return "bg-light-primary-container text-light-on-primary-container";
    default: return "bg-light-surface-container text-light-on-surface-variant";
  }
}

// =============================================================================
// Perfil público (E11 — endpoints /candidates/me/page)
// =============================================================================

export interface PublicProfileSettings {
  slug: string;
  headline?: string;
  about?: string;
  isPublished: boolean;
  showSummary: boolean;
  showExperience: boolean;
  showSkills: boolean;
  showContact: boolean;
  viewsCount: number;
}

export interface DashboardRecommendedJob {
  jobId: string;
  title: string;
  companyName: string;
  score: number;
}

export interface DashboardUpcomingInterview {
  id: string;
  title: string;
  scheduledAt: string;
}

export interface CandidateDashboard {
  completeness: number;
  atsScore?: number | null;
  applicationsTotal: number;
  profileViews: number;
  recommendedJobs: DashboardRecommendedJob[];
  upcomingInterviews: DashboardUpcomingInterview[];
}

export async function getCandidateDashboard(): Promise<CandidateDashboard> {
  const res = await apiFetch<{ data: CandidateDashboard }>("/api/v1/candidates/me/dashboard");
  return res.data;
}

export async function getPublicProfileSettings(): Promise<PublicProfileSettings> {
  const res = await apiFetch<{ data: PublicProfileSettings }>("/api/v1/candidates/me/page");
  return res.data;
}

export async function updatePublicProfileSettings(data: Partial<PublicProfileSettings>): Promise<void> {
  await apiFetch("/api/v1/candidates/me/page", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function publishPublicProfile(publish: boolean): Promise<void> {
  await apiFetch(`/api/v1/candidates/me/page/${publish ? "publish" : "unpublish"}`, { method: "POST" });
}

// =============================================================================
// LGPD (E22 — endpoints /me/consents, /candidates/me/export)
// =============================================================================

export interface ConsentItem {
  id: string;
  type: string;
  version: string;
  granted: boolean;
  createdAt: string;
}

export async function listConsents(): Promise<ConsentItem[]> {
  const res = await apiFetch<{ data: ConsentItem[] }>("/api/v1/me/consents");
  return res.data;
}

export async function grantConsent(type: string, granted: boolean): Promise<void> {
  await apiFetch("/api/v1/me/consents", {
    method: "POST",
    body: JSON.stringify({ type, granted }),
  });
}

export async function requestDataExport(): Promise<{ requestId: string }> {
  const res = await apiFetch<{ data: { requestId: string } }>("/api/v1/candidates/me/export", { method: "POST" });
  return res.data;
}

export async function requestAccountDeletion(): Promise<{ requestId: string }> {
  const res = await apiFetch<{ data: { requestId: string } }>("/api/v1/candidates/me", { method: "DELETE" });
  return res.data;
}

// =============================================================================
// Conta e segurança (E05/E21)
// =============================================================================

export interface SessionItem {
  id: string;
  userAgent?: string;
  ip?: string;
  current: boolean;
  createdAt: string;
  lastUsedAt?: string;
  expiresAt: string;
}

export interface NotificationPreferences {
  applicationUpdates: boolean;
  recommendedJobs: boolean;
  interviewReminders: boolean;
  digestFrequency: "daily" | "weekly" | "off";
}

export interface MeProfile {
  id: string;
  fullName: string;
  email: string;
  phoneE164?: string | null;
  timezone?: string | null;
  locale?: string | null;
  avatarUrl?: string | null;
  isSuperAdmin: boolean;
  emailVerified: boolean;
  mfaEnabled: boolean;
}

export async function getMe(): Promise<MeProfile> {
  const res = await apiFetch<{ data: MeProfile }>("/api/v1/me");
  return res.data;
}

export async function resendVerification(email: string): Promise<void> {
  await apiFetch("/api/v1/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function listSessions(): Promise<SessionItem[]> {
  const res = await apiFetch<{ data: SessionItem[] }>("/api/v1/auth/sessions");
  return res.data;
}

export async function revokeSession(id: string): Promise<void> {
  await apiFetch(`/api/v1/auth/sessions/${id}`, { method: "DELETE" });
}

export async function revokeOtherSessions(): Promise<void> {
  await apiFetch("/api/v1/auth/logout-all", { method: "POST" });
}

export async function updateMe(data: { fullName?: string; phoneE164?: string; timezone?: string }): Promise<void> {
  await apiFetch("/api/v1/me", { method: "PATCH", body: JSON.stringify(data) });
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiFetch("/api/v1/me/password", {
    method: "PATCH",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function setupMfa(): Promise<{ secret: string; qrCodeUri: string }> {
  const res = await apiFetch<{ data: { secret: string; qrCodeUri: string } }>("/api/v1/auth/mfa/setup", { method: "POST" });
  return res.data;
}

export async function disableMfa(password: string): Promise<void> {
  await apiFetch("/api/v1/auth/mfa/disable", { method: "POST", body: JSON.stringify({ password }) });
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const res = await apiFetch<{ data: NotificationPreferences }>("/api/v1/me/notification-preferences");
  return res.data;
}

export async function updateNotificationPreferences(prefs: NotificationPreferences): Promise<void> {
  await apiFetch("/api/v1/me/notification-preferences", {
    method: "PUT",
    body: JSON.stringify(prefs),
  });
}