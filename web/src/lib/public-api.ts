import { apiFetch } from "./api";

export interface PublicCompanyPage {
  company: {
    id: string; name: string; slug: string; logoUrl?: string; about?: string;
    segment?: string; size?: string; website?: string; city?: string; state?: string;
    latitude?: number; longitude?: number;
  };
  page: {
    headline?: string; subheadline?: string; about?: string; culture?: string;
    benefitsJson: string; sectionsJson: string; themeJson: string; seoJson: string;
  };
  jobs: PublicJobCard[];
}

export interface PublicJobCard {
  id: string; title: string; slug: string; workModel: string; contractType: string;
  city?: string; state?: string; salaryMinCents?: number; salaryMaxCents?: number;
  salaryVisible: boolean; publishedAt?: string;
}

export interface PublicJobDetail {
  id: string; title: string; slug: string; description: string; responsibilities?: string;
  requirements?: string; niceToHave?: string; workModel: string; workPeriod: string;
  contractType: string; seniority: string; educationLevel: string;
  salaryMinCents?: number; salaryMaxCents?: number; salaryVisible: boolean; isPcd: boolean;
  city?: string; state?: string; latitude?: number; longitude?: number;
  publishedAt?: string; expiresAt?: string;
  company: { id: string; name: string; slug: string; logoUrl?: string; about?: string; city?: string; state?: string };
  benefits: { name: string; description?: string }[];
  skills: { skillId: string; name: string; isRequired: boolean; level?: string }[];
}

export interface PublicJobsResponse {
  items: {
    id: string; title: string; slug: string; companyName: string; companySlug: string;
    companyLogoUrl?: string; workModel: string; contractType: string; city?: string; state?: string;
    salaryMinCents?: number; salaryMaxCents?: number; salaryVisible: boolean; publishedAt?: string;
  }[];
  page: number; pageSize: number; total: number; totalPages: number;
}

export async function getPublicCompanyPage(slug: string): Promise<PublicCompanyPage> {
  const res = await apiFetch<{ data: PublicCompanyPage }>(`/api/v1/public/companies/${slug}`);
  return res.data;
}

export async function getPublicJob(slug: string): Promise<PublicJobDetail> {
  const res = await apiFetch<{ data: PublicJobDetail }>(`/api/v1/public/jobs/${slug}`);
  return res.data;
}

export async function searchPublicJobs(params: {
  q?: string; city?: string; workModel?: string; contractType?: string;
  salaryMin?: number; isPcd?: boolean; page?: number; pageSize?: number; sort?: string;
}): Promise<PublicJobsResponse> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  });
  return apiFetch<PublicJobsResponse>(`/api/v1/search/jobs?${qs.toString()}`);
}

export function formatSalary(min?: number, max?: number, visible = true): string {
  if (!visible || (!min && !max)) return "Salário a combinar";
  const fmt = (v: number) => (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  if (min) return `A partir de ${fmt(min)}`;
  return `Até ${fmt(max!)}`;
}