import { apiFetch } from "./api";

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