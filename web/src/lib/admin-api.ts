import { apiFetch } from "./api";

// =============================================================================
// Envelope / parsing helpers (defensive against { data }, arrays and paged shapes)
// =============================================================================

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

type QueryValue = string | number | boolean | undefined | null;

function buildQuery(params: Record<string, QueryValue>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const str = String(value);
    if (str === "") continue;
    qs.set(key, str);
  }
  const query = qs.toString();
  return query ? `?${query}` : "";
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function arr(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function str(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
}

function nullableStr(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const out = str(value);
  return out === "" ? null : out;
}

function num(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function nullableNum(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function bool(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "1") return true;
    if (normalized === "false" || normalized === "0") return false;
  }
  if (typeof value === "number") return value !== 0;
  return fallback;
}

function jsonStr(value: unknown, fallback = "{}"): string {
  if (typeof value === "string") return value === "" ? fallback : value;
  if (value === null || value === undefined) return fallback;
  try {
    return JSON.stringify(value);
  } catch {
    return fallback;
  }
}

export function unwrapData<T>(res: unknown): T {
  const obj = asRecord(res);
  if ("data" in obj) return obj.data as T;
  return res as T;
}

export function normalizeList<T>(res: unknown): T[] {
  if (Array.isArray(res)) return res as T[];
  const obj = asRecord(res);
  const data = obj.data;
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const inner = asRecord(data);
    if (Array.isArray(inner.items)) return inner.items as T[];
  }
  if (Array.isArray(obj.items)) return obj.items as T[];
  return [];
}

export function normalizePaged<T>(
  res: unknown,
  fallbackPage = 1,
  fallbackPageSize = 20
): Paged<T> {
  if (Array.isArray(res)) {
    return {
      items: res as T[],
      page: fallbackPage,
      pageSize: fallbackPageSize,
      total: res.length,
    };
  }
  const obj = asRecord(res);
  let rawData: unknown = obj.data;
  let rawMeta: unknown = obj.meta;

  if (rawData && typeof rawData === "object" && !Array.isArray(rawData)) {
    const inner = asRecord(rawData);
    if (Array.isArray(inner.items)) {
      rawData = inner.items;
      rawMeta = { ...inner, ...asRecord(obj.meta) };
    }
  }
  if (Array.isArray(obj.items) && rawData === undefined) {
    rawData = obj.items;
  }

  const items = Array.isArray(rawData) ? (rawData as T[]) : [];
  const meta = asRecord(rawMeta);
  const page = Math.max(1, Math.round(num(meta.page, fallbackPage)));
  const pageSize = Math.max(1, Math.round(num(meta.pageSize, fallbackPageSize)));
  const total = Math.max(0, Math.round(num(meta.total, items.length)));
  return { items, page, pageSize, total };
}

// =============================================================================
// Enums / unions
// =============================================================================

export type AdminTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "teal"
  | "coral";

export interface StatusMeta {
  label: string;
  tone: AdminTone;
}

// =============================================================================
// Overview & metrics
// =============================================================================

export interface AdminOverviewAi {
  runs30d: number;
  costUsd: number;
  failures: number;
}

export interface AdminOverviewModeration {
  open: number;
  resolved30d: number;
}

export interface AdminOverviewLgpd {
  pending: number;
  overdue: number;
}

export interface AdminRevenuePoint {
  month: string;
  mrrCents: number;
  revenueCents: number;
}

export interface AdminTopCompany {
  id: string;
  name: string;
  mrrCents: number;
  activeJobs: number;
}

export interface AdminAlert {
  severity: string;
  message: string;
}

export interface AdminOverview {
  mrrCents: number;
  arrCents: number;
  activeCompanies: number;
  trialCompanies: number;
  activeCandidates: number;
  publishedJobs: number;
  applications30d: number;
  hires30d: number;
  churnRate: number;
  ai: AdminOverviewAi;
  moderation: AdminOverviewModeration;
  lgpd: AdminOverviewLgpd;
  revenueSeries: AdminRevenuePoint[];
  topCompanies: AdminTopCompany[];
  alerts: AdminAlert[];
}

export interface AdminMetricPoint {
  month: string;
  mrrCents: number;
  revenueCents: number;
}

function normalizeRevenueSeries(value: unknown): AdminRevenuePoint[] {
  return arr(value).map((entry) => {
    const r = asRecord(entry);
    const mrrCents = num(r.mrrCents ?? r.mrr);
    const revenueCents = num(
      r.revenueCents ?? r.receivedCents ?? r.revenue ?? r.mrrCents ?? r.mrr
    );
    return {
      month: str(r.month ?? r.period ?? r.label ?? r.date ?? r.name),
      mrrCents,
      revenueCents,
    };
  });
}

function normalizeOverview(raw: unknown): AdminOverview {
  const r = asRecord(raw);
  const ai = asRecord(r.ai);
  const moderation = asRecord(r.moderation);
  const lgpd = asRecord(r.lgpd);
  return {
    mrrCents: num(r.mrrCents),
    arrCents: num(r.arrCents),
    activeCompanies: num(r.activeCompanies),
    trialCompanies: num(r.trialCompanies),
    activeCandidates: num(r.activeCandidates),
    publishedJobs: num(r.publishedJobs),
    applications30d: num(r.applications30d),
    hires30d: num(r.hires30d),
    churnRate: num(r.churnRate),
    ai: {
      runs30d: num(ai.runs30d ?? ai.runs),
      costUsd: num(ai.costUsd ?? ai.cost),
      failures: num(ai.failures),
    },
    moderation: {
      open: num(moderation.open ?? moderation.openCount),
      resolved30d: num(moderation.resolved30d),
    },
    lgpd: {
      pending: num(lgpd.pending),
      overdue: num(lgpd.overdue),
    },
    revenueSeries: normalizeRevenueSeries(r.revenueSeries),
    topCompanies: arr(r.topCompanies).map((entry) => {
      const c = asRecord(entry);
      return {
        id: str(c.id),
        name: str(c.name ?? c.tradeName ?? c.legalName),
        mrrCents: num(c.mrrCents),
        activeJobs: num(c.activeJobs),
      };
    }),
    alerts: arr(r.alerts).map((entry) => {
      const a = asRecord(entry);
      return {
        severity: str(a.severity, "info").toLowerCase(),
        message: str(a.message),
      };
    }),
  };
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const res = await apiFetch<unknown>("/api/v1/admin/overview");
  return normalizeOverview(unwrapData<unknown>(res));
}

export function normalizeMetricSeries(res: unknown): AdminMetricPoint[] {
  const payload = unwrapData<unknown>(res);
  const obj = asRecord(payload);
  const list = Array.isArray(payload)
    ? payload
    : arr(obj.series ?? obj.points ?? obj.items ?? obj.data);
  return list.map((entry) => {
    const r = asRecord(entry);
    const mrrCents = num(r.mrrCents ?? r.mrr);
    const revenueCents = num(
      r.revenueCents ?? r.receivedCents ?? r.revenue ?? r.valueCents ?? r.value ?? r.mrrCents ?? r.mrr
    );
    return {
      month: str(r.month ?? r.period ?? r.label ?? r.date ?? r.name),
      mrrCents,
      revenueCents,
    };
  });
}

export async function getAdminMetrics(): Promise<AdminMetricPoint[]> {
  const res = await apiFetch<unknown>("/api/v1/admin/metrics");
  return normalizeMetricSeries(res);
}

// =============================================================================
// Companies
// =============================================================================

export interface AdminCompanyListItem {
  id: string;
  legalName: string;
  tradeName: string;
  slug: string;
  cnpj: string;
  segment: string;
  size: string;
  status: string;
  planCode: string;
  planName: string;
  subscriptionStatus: string;
  mrrCents: number;
  activeJobs: number;
  applicationsCount: number;
  membersCount: number;
  createdAt: string;
}

export interface AdminCompanyPlan {
  code: string;
  name: string;
  priceMonthCents: number;
  status: string;
  billingCycle: string;
  currentPeriodEnd: string | null;
}

export interface AdminCompanyAddress {
  label: string;
  street: string;
  number: string;
  city: string;
  state: string;
  zipcode: string;
}

export interface AdminCompanyMember {
  userId: string;
  fullName: string;
  email: string;
  role: string;
}

export interface AdminCompanyStats {
  activeJobs: number;
  totalJobs: number;
  applications: number;
  hires: number;
  candidatesInTalentPool: number;
  aiRuns30d: number;
}

export interface AdminCompanyDetail {
  id: string;
  legalName: string;
  tradeName: string;
  slug: string;
  cnpj: string;
  segment: string;
  size: string;
  description: string;
  website: string;
  email: string;
  phoneE164: string;
  status: string;
  logoUrl: string;
  primaryColor: string;
  createdAt: string;
  verifiedAt: string | null;
  plan: AdminCompanyPlan | null;
  addresses: AdminCompanyAddress[];
  members: AdminCompanyMember[];
  stats: AdminCompanyStats;
}

export interface ListCompaniesParams {
  q?: string;
  status?: string;
  planCode?: string;
  page?: number;
  pageSize?: number;
}

function normalizeCompanyListItem(raw: unknown): AdminCompanyListItem {
  const r = asRecord(raw);
  return {
    id: str(r.id),
    legalName: str(r.legalName ?? r.name),
    tradeName: str(r.tradeName ?? r.name ?? r.legalName),
    slug: str(r.slug),
    cnpj: str(r.cnpj),
    segment: str(r.segment),
    size: str(r.size),
    status: str(r.status),
    planCode: str(r.planCode),
    planName: str(r.planName),
    subscriptionStatus: str(r.subscriptionStatus),
    mrrCents: num(r.mrrCents),
    activeJobs: num(r.activeJobs),
    applicationsCount: num(r.applicationsCount),
    membersCount: num(r.membersCount),
    createdAt: str(r.createdAt),
  };
}

export async function listAdminCompanies(
  params: ListCompaniesParams = {}
): Promise<Paged<AdminCompanyListItem>> {
  const query = buildQuery({
    q: params.q,
    status: params.status,
    planCode: params.planCode,
    page: params.page,
    pageSize: params.pageSize,
  });
  const res = await apiFetch<unknown>(`/api/v1/admin/companies${query}`);
  const paged = normalizePaged<unknown>(res, params.page ?? 1, params.pageSize ?? 20);
  return { ...paged, items: paged.items.map(normalizeCompanyListItem) };
}

export async function getAdminCompany(id: string): Promise<AdminCompanyDetail> {
  const res = await apiFetch<unknown>(`/api/v1/admin/companies/${encodeURIComponent(id)}`);
  const r = asRecord(unwrapData<unknown>(res));
  const rawPlan = r.plan === null || r.plan === undefined ? null : asRecord(r.plan);
  const plan: AdminCompanyPlan | null = rawPlan
    ? {
        code: str(rawPlan.code),
        name: str(rawPlan.name),
        priceMonthCents: num(rawPlan.priceMonthCents ?? rawPlan.priceCents ?? 0),
        status: str(rawPlan.status),
        billingCycle: str(rawPlan.billingCycle),
        currentPeriodEnd: nullableStr(rawPlan.currentPeriodEnd),
      }
    : null;
  const stats = asRecord(r.stats);
  return {
    id: str(r.id),
    legalName: str(r.legalName),
    tradeName: str(r.tradeName),
    slug: str(r.slug),
    cnpj: str(r.cnpj),
    segment: str(r.segment),
    size: str(r.size),
    description: str(r.description),
    website: str(r.website),
    email: str(r.email),
    phoneE164: str(r.phoneE164),
    status: str(r.status),
    logoUrl: str(r.logoUrl),
    primaryColor: str(r.primaryColor),
    createdAt: str(r.createdAt),
    verifiedAt: nullableStr(r.verifiedAt),
    plan,
    addresses: arr(r.addresses).map((entry) => {
      const a = asRecord(entry);
      return {
        label: str(a.label),
        street: str(a.street),
        number: str(a.number),
        city: str(a.city),
        state: str(a.state),
        zipcode: str(a.zipcode ?? a.zipCode),
      };
    }),
    members: arr(r.members).map((entry) => {
      const m = asRecord(entry);
      return {
        userId: str(m.userId),
        fullName: str(m.fullName ?? m.name),
        email: str(m.email ?? m.userEmail),
        role: str(m.role),
      };
    }),
    stats: {
      activeJobs: num(stats.activeJobs),
      totalJobs: num(stats.totalJobs),
      applications: num(stats.applications),
      hires: num(stats.hires),
      candidatesInTalentPool: num(stats.candidatesInTalentPool),
      aiRuns30d: num(stats.aiRuns30d),
    },
  };
}

export type AdminCompanyStatusAction = "active" | "suspended";

export async function setAdminCompanyStatus(
  id: string,
  status: AdminCompanyStatusAction
): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/companies/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

// =============================================================================
// Users
// =============================================================================

export interface AdminUserCompanyRef {
  id: string;
  name: string;
  role: string;
}

export interface AdminUserListItem {
  id: string;
  fullName: string;
  email: string;
  phoneE164: string;
  status: string;
  isSuperAdmin: boolean;
  mfaEnabled: boolean;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  companies: AdminUserCompanyRef[];
}

export interface AdminUserSession {
  id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  active: boolean;
}

export interface AdminUserMembership {
  companyId: string;
  companyName: string;
  role: string;
  status: string;
}

export interface AdminUserConsent {
  type: string;
  version: string;
  granted: boolean;
  createdAt: string;
}

export interface AdminUserLgpdRequest {
  id: string;
  type: string;
  status: string;
  requestedAt: string;
}

export interface AdminUserDetail extends AdminUserListItem {
  sessions: AdminUserSession[];
  memberships: AdminUserMembership[];
  consents: AdminUserConsent[];
  lgpdRequests: AdminUserLgpdRequest[];
}

export interface ListUsersParams {
  q?: string;
  role?: string;
  status?: string;
  mfa?: boolean | "true" | "false";
  page?: number;
  pageSize?: number;
}

function normalizeUserCompanyRef(raw: unknown): AdminUserCompanyRef {
  const r = asRecord(raw);
  return {
    id: str(r.id ?? r.companyId),
    name: str(r.name ?? r.companyName),
    role: str(r.role),
  };
}

function normalizeUserListItem(raw: unknown): AdminUserListItem {
  const r = asRecord(raw);
  return {
    id: str(r.id),
    fullName: str(r.fullName ?? r.name),
    email: str(r.email),
    phoneE164: str(r.phoneE164 ?? r.phone),
    status: str(r.status),
    isSuperAdmin: bool(r.isSuperAdmin),
    mfaEnabled: bool(r.mfaEnabled),
    emailVerified: bool(r.emailVerified),
    createdAt: str(r.createdAt),
    lastLoginAt: nullableStr(r.lastLoginAt),
    companies: arr(r.companies).map(normalizeUserCompanyRef),
  };
}

export async function listAdminUsers(
  params: ListUsersParams = {}
): Promise<Paged<AdminUserListItem>> {
  const query = buildQuery({
    q: params.q,
    role: params.role,
    status: params.status,
    mfa: params.mfa,
    page: params.page,
    pageSize: params.pageSize,
  });
  const res = await apiFetch<unknown>(`/api/v1/admin/users${query}`);
  const paged = normalizePaged<unknown>(res, params.page ?? 1, params.pageSize ?? 20);
  return { ...paged, items: paged.items.map(normalizeUserListItem) };
}

export async function getAdminUser(id: string): Promise<AdminUserDetail> {
  const res = await apiFetch<unknown>(`/api/v1/admin/users/${encodeURIComponent(id)}`);
  const r = asRecord(unwrapData<unknown>(res));
  const base = normalizeUserListItem(r);
  const memberships: AdminUserMembership[] = arr(r.memberships).map((entry) => {
    const m = asRecord(entry);
    return {
      companyId: str(m.companyId),
      companyName: str(m.companyName ?? m.name),
      role: str(m.role),
      status: str(m.status),
    };
  });
  const companies =
    base.companies.length > 0
      ? base.companies
      : memberships.map((m) => ({ id: m.companyId, name: m.companyName, role: m.role }));
  return {
    ...base,
    companies,
    sessions: arr(r.sessions).map((entry) => {
      const s = asRecord(entry);
      return {
        id: str(s.id),
        userAgent: str(s.userAgent),
        ip: str(s.ip),
        createdAt: str(s.createdAt),
        lastUsedAt: str(s.lastUsedAt ?? s.lastUsedAtUtc),
        expiresAt: str(s.expiresAt),
        active: bool(s.active ?? s.isActive),
      };
    }),
    memberships,
    consents: arr(r.consents).map((entry) => {
      const c = asRecord(entry);
      return {
        type: str(c.type),
        version: str(c.version),
        granted: bool(c.granted),
        createdAt: str(c.createdAt),
      };
    }),
    lgpdRequests: arr(r.lgpdRequests).map((entry) => {
      const l = asRecord(entry);
      return {
        id: str(l.id),
        type: str(l.type),
        status: str(l.status),
        requestedAt: str(l.requestedAt),
      };
    }),
  };
}

export type AdminUserStatusAction = "active" | "suspended";

export async function setAdminUserStatus(
  id: string,
  status: AdminUserStatusAction
): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/users/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

// =============================================================================
// Jobs
// =============================================================================

export interface AdminJobListItem {
  id: string;
  title: string;
  slug: string;
  companyId: string;
  companyName: string;
  status: string;
  workModel: string;
  contractType: string;
  seniority: string;
  applicationsCount: number;
  publishedAt: string | null;
  createdAt: string;
}

export interface ListJobsParams {
  q?: string;
  status?: string;
  companyId?: string;
  page?: number;
  pageSize?: number;
}

function normalizeJob(raw: unknown): AdminJobListItem {
  const r = asRecord(raw);
  return {
    id: str(r.id),
    title: str(r.title),
    slug: str(r.slug),
    companyId: str(r.companyId),
    companyName: str(r.companyName),
    status: str(r.status),
    workModel: str(r.workModel),
    contractType: str(r.contractType),
    seniority: str(r.seniority),
    applicationsCount: num(r.applicationsCount),
    publishedAt: nullableStr(r.publishedAt),
    createdAt: str(r.createdAt),
  };
}

export async function listAdminJobs(
  params: ListJobsParams = {}
): Promise<Paged<AdminJobListItem>> {
  const query = buildQuery({
    q: params.q,
    status: params.status,
    companyId: params.companyId,
    page: params.page,
    pageSize: params.pageSize,
  });
  const res = await apiFetch<unknown>(`/api/v1/admin/jobs${query}`);
  const paged = normalizePaged<unknown>(res, params.page ?? 1, params.pageSize ?? 20);
  return { ...paged, items: paged.items.map(normalizeJob) };
}

/**
 * Não existe GET /admin/jobs/{id}: busca pelo termo e procura pelo id na lista.
 * Se não encontrar, varre a primeira página (100 itens) como fallback.
 */
export async function findAdminJobById(id: string): Promise<AdminJobListItem> {
  const byQuery = await listAdminJobs({ q: id, page: 1, pageSize: 50 });
  const found = byQuery.items.find((job) => job.id.toLowerCase() === id.toLowerCase());
  if (found) return found;

  const firstPage = await listAdminJobs({ page: 1, pageSize: 100 });
  const foundInPage = firstPage.items.find((job) => job.id.toLowerCase() === id.toLowerCase());
  if (foundInPage) return foundInPage;

  if (firstPage.total > firstPage.items.length && firstPage.items.length > 0) {
    const maxPages = Math.min(Math.ceil(firstPage.total / firstPage.items.length), 10);
    for (let page = 2; page <= maxPages; page += 1) {
      const next = await listAdminJobs({ page, pageSize: 100 });
      const match = next.items.find((job) => job.id.toLowerCase() === id.toLowerCase());
      if (match) return match;
    }
  }

  throw new Error("Vaga não encontrada.");
}

export type AdminJobModerationAction = "pause" | "close" | "republish" | "approve" | "remove";

export interface ModerateJobBody {
  action: AdminJobModerationAction;
  reason?: string;
}

export async function moderateAdminJob(id: string, body: ModerateJobBody): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/jobs/${encodeURIComponent(id)}/moderation`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

// =============================================================================
// Applications
// =============================================================================

export interface AdminApplicationListItem {
  id: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  candidateName: string;
  candidateEmail: string;
  status: string;
  stageName: string | null;
  matchScore: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListApplicationsParams {
  status?: string;
  companyId?: string;
  jobId?: string;
  page?: number;
  pageSize?: number;
}

function normalizeApplication(raw: unknown): AdminApplicationListItem {
  const r = asRecord(raw);
  return {
    id: str(r.id),
    jobId: str(r.jobId),
    jobTitle: str(r.jobTitle),
    companyId: str(r.companyId),
    companyName: str(r.companyName),
    candidateName: str(r.candidateName),
    candidateEmail: str(r.candidateEmail),
    status: str(r.status),
    stageName: nullableStr(r.stageName),
    matchScore: nullableNum(r.matchScore),
    createdAt: str(r.createdAt),
    updatedAt: str(r.updatedAt),
  };
}

export async function listAdminApplications(
  params: ListApplicationsParams = {}
): Promise<Paged<AdminApplicationListItem>> {
  const query = buildQuery({
    status: params.status,
    companyId: params.companyId,
    jobId: params.jobId,
    page: params.page,
    pageSize: params.pageSize,
  });
  const res = await apiFetch<unknown>(`/api/v1/admin/applications${query}`);
  const paged = normalizePaged<unknown>(res, params.page ?? 1, params.pageSize ?? 20);
  return { ...paged, items: paged.items.map(normalizeApplication) };
}

// =============================================================================
// Plans
// =============================================================================

export interface AdminPlan {
  id: string;
  code: string;
  audience: string;
  name: string;
  description: string;
  priceMonthCents: number;
  priceYearCents: number;
  currency: string;
  limitsJson: string;
  featuresJson: string;
  isActive: boolean;
  sortOrder: number;
}

export interface CreateAdminPlanBody {
  code: string;
  audience: string;
  name: string;
  description?: string;
  priceMonthCents: number;
  priceYearCents: number;
  limitsJson?: string;
  featuresJson?: string;
  sortOrder?: number;
}

export interface UpdateAdminPlanBody {
  name: string;
  description?: string;
  priceMonthCents: number;
  priceYearCents: number;
  limitsJson?: string;
  featuresJson?: string;
  isActive: boolean;
  sortOrder: number;
}

function normalizePlan(raw: unknown): AdminPlan {
  const r = asRecord(raw);
  return {
    id: str(r.id),
    code: str(r.code),
    audience: str(r.audience),
    name: str(r.name),
    description: str(r.description),
    priceMonthCents: num(r.priceMonthCents),
    priceYearCents: num(r.priceYearCents),
    currency: str(r.currency, "BRL"),
    limitsJson: jsonStr(r.limitsJson, "{}"),
    featuresJson: jsonStr(r.featuresJson, "[]"),
    isActive: bool(r.isActive),
    sortOrder: num(r.sortOrder),
  };
}

export async function listAdminPlans(): Promise<AdminPlan[]> {
  const res = await apiFetch<unknown>("/api/v1/admin/plans");
  return normalizeList<unknown>(res).map(normalizePlan);
}

export async function createAdminPlan(body: CreateAdminPlanBody): Promise<AdminPlan | null> {
  const res = await apiFetch<unknown>("/api/v1/admin/plans", {
    method: "POST",
    body: JSON.stringify(body),
  });
  const data = unwrapData<unknown>(res);
  if (data && typeof data === "object" && "id" in asRecord(data)) return normalizePlan(data);
  return null;
}

export async function updateAdminPlan(id: string, body: UpdateAdminPlanBody): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/plans/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

// =============================================================================
// Subscriptions
// =============================================================================

export interface AdminSubscriptionListItem {
  id: string;
  companyId: string;
  companyName: string;
  planCode: string;
  planName: string;
  status: string;
  mrrCents: number;
  currentPeriodEnd: string | null;
  createdAt: string;
}

export interface ListSubscriptionsParams {
  status?: string;
  page?: number;
  pageSize?: number;
}

function normalizeSubscription(raw: unknown): AdminSubscriptionListItem {
  const r = asRecord(raw);
  return {
    id: str(r.id),
    companyId: str(r.companyId),
    companyName: str(r.companyName),
    planCode: str(r.planCode),
    planName: str(r.planName),
    status: str(r.status),
    mrrCents: num(r.mrrCents),
    currentPeriodEnd: nullableStr(r.currentPeriodEnd),
    createdAt: str(r.createdAt),
  };
}

export async function listAdminSubscriptions(
  params: ListSubscriptionsParams = {}
): Promise<Paged<AdminSubscriptionListItem>> {
  const query = buildQuery({
    status: params.status,
    page: params.page,
    pageSize: params.pageSize,
  });
  const res = await apiFetch<unknown>(`/api/v1/admin/subscriptions${query}`);
  const paged = normalizePaged<unknown>(res, params.page ?? 1, params.pageSize ?? 20);
  return { ...paged, items: paged.items.map(normalizeSubscription) };
}

// =============================================================================
// Invoices
// =============================================================================

export interface AdminInvoiceListItem {
  id: string;
  number: string;
  companyId: string | null;
  companyName: string;
  amountCents: number;
  status: string;
  dueDate: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface ListInvoicesParams {
  status?: string;
  page?: number;
  pageSize?: number;
}

function normalizeInvoice(raw: unknown): AdminInvoiceListItem {
  const r = asRecord(raw);
  return {
    id: str(r.id),
    number: str(r.number),
    companyId: nullableStr(r.companyId),
    companyName: str(r.companyName),
    amountCents: num(r.amountCents),
    status: str(r.status),
    dueDate: nullableStr(r.dueDate),
    paidAt: nullableStr(r.paidAt),
    createdAt: str(r.createdAt),
  };
}

export async function listAdminInvoices(
  params: ListInvoicesParams = {}
): Promise<Paged<AdminInvoiceListItem>> {
  const query = buildQuery({
    status: params.status,
    page: params.page,
    pageSize: params.pageSize,
  });
  const res = await apiFetch<unknown>(`/api/v1/admin/invoices${query}`);
  const paged = normalizePaged<unknown>(res, params.page ?? 1, params.pageSize ?? 20);
  return { ...paged, items: paged.items.map(normalizeInvoice) };
}

// =============================================================================
// AI usage
// =============================================================================

export interface AdminAiUsageTotals {
  runs: number;
  costUsd: number;
  failures: number;
  successRatePct: number;
}

export interface AdminAiProviderUsage {
  provider: string;
  runs: number;
  costUsd: number;
  failures: number;
}

export interface AdminAiModelUsage {
  model: string;
  runs: number;
  costUsd: number;
  avgLatencyMs: number;
}

export interface AdminAiCompanyUsage {
  companyId: string;
  companyName: string;
  runs: number;
  costUsd: number;
}

export interface AdminAiUsage {
  totals: AdminAiUsageTotals;
  byProvider: AdminAiProviderUsage[];
  byModel: AdminAiModelUsage[];
  byCompany: AdminAiCompanyUsage[];
}

export async function getAdminAiUsage(days = 30): Promise<AdminAiUsage> {
  const res = await apiFetch<unknown>(`/api/v1/admin/ai/usage${buildQuery({ days })}`);
  const payload = unwrapData<unknown>(res);
  const r = asRecord(payload);
  const totals = asRecord(r.totals);
  const runs = num(totals.runs);
  const failures = num(totals.failures);
  const successRatePct =
    totals.successRatePct !== undefined && totals.successRatePct !== null
      ? num(totals.successRatePct)
      : runs > 0
        ? ((runs - failures) / runs) * 100
        : 0;
  return {
    totals: {
      runs,
      costUsd: num(totals.costUsd),
      failures,
      successRatePct,
    },
    byProvider: arr(r.byProvider).map((entry) => {
      const p = asRecord(entry);
      return {
        provider: str(p.provider),
        runs: num(p.runs),
        costUsd: num(p.costUsd),
        failures: num(p.failures),
      };
    }),
    byModel: arr(r.byModel).map((entry) => {
      const m = asRecord(entry);
      return {
        model: str(m.model),
        runs: num(m.runs),
        costUsd: num(m.costUsd),
        avgLatencyMs: num(m.avgLatencyMs),
      };
    }),
    byCompany: arr(r.byCompany).map((entry) => {
      const c = asRecord(entry);
      return {
        companyId: str(c.companyId),
        companyName: str(c.companyName),
        runs: num(c.runs),
        costUsd: num(c.costUsd),
      };
    }),
  };
}

// =============================================================================
// Moderation
// =============================================================================

export interface AdminModerationCase {
  id: string;
  entityType: string;
  entityId: string;
  companyId: string | null;
  reason: string;
  details: string | null;
  status: string;
  createdAt: string;
}

export async function listAdminModeration(status?: string): Promise<AdminModerationCase[]> {
  const res = await apiFetch<unknown>(`/api/v1/admin/moderation${buildQuery({ status })}`);
  return normalizeList<unknown>(res).map((entry) => {
    const r = asRecord(entry);
    return {
      id: str(r.id),
      entityType: str(r.entityType),
      entityId: str(r.entityId),
      companyId: nullableStr(r.companyId),
      reason: str(r.reason),
      details: nullableStr(r.details),
      status: str(r.status),
      createdAt: str(r.createdAt),
    };
  });
}

export type AdminModerationEntityFilter = string;

export async function resolveAdminModeration(
  id: string,
  body: { resolution: string; dismiss: boolean }
): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/moderation/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

// =============================================================================
// LGPD
// =============================================================================

export interface AdminLgpdRequest {
  id: string;
  userId: string;
  type: string;
  status: string;
  requestedAt: string;
  dueAt: string;
  completedAt: string | null;
}

export async function listAdminLgpdRequests(status?: string): Promise<AdminLgpdRequest[]> {
  const res = await apiFetch<unknown>(`/api/v1/admin/lgpd/requests${buildQuery({ status })}`);
  return normalizeList<unknown>(res).map((entry) => {
    const r = asRecord(entry);
    return {
      id: str(r.id),
      userId: str(r.userId),
      type: str(r.type),
      status: str(r.status),
      requestedAt: str(r.requestedAt),
      dueAt: str(r.dueAt),
      completedAt: nullableStr(r.completedAt),
    };
  });
}

export type AdminLgpdAction = "start" | "complete" | "reject";

export async function processAdminLgpdRequest(
  id: string,
  body: { action: AdminLgpdAction; notes?: string }
): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/lgpd/requests/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function isLgpdOverdue(request: Pick<AdminLgpdRequest, "status" | "dueAt">): boolean {
  const normalized = normalizeKey(request.status);
  if (normalized === "completed" || normalized === "rejected") return false;
  if (!request.dueAt) return false;
  const due = new Date(request.dueAt).getTime();
  return Number.isFinite(due) && due < Date.now();
}

export function lgpdProtocol(request: Pick<AdminLgpdRequest, "id" | "requestedAt">): string {
  const date = new Date(request.requestedAt);
  const year = Number.isNaN(date.getTime()) ? new Date().getFullYear() : date.getFullYear();
  return `LGPD-${year}-${shortId(request.id, 6).toUpperCase()}`;
}

// =============================================================================
// Audit
// =============================================================================

export interface AdminAuditLog {
  id: string;
  actorUserId: string | null;
  actorRole: string | null;
  companyId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  beforeJson: string | null;
  afterJson: string | null;
  ip: string | null;
  requestId: string | null;
  reason: string | null;
  createdAt: string;
}

export interface ListAuditParams {
  companyId?: string;
  actorUserId?: string;
  entityType?: string;
  entityId?: string;
  page?: number;
  pageSize?: number;
}

function normalizeAuditLog(raw: unknown): AdminAuditLog {
  const r = asRecord(raw);
  return {
    id: str(r.id),
    actorUserId: nullableStr(r.actorUserId),
    actorRole: nullableStr(r.actorRole),
    companyId: nullableStr(r.companyId),
    action: str(r.action),
    entityType: str(r.entityType),
    entityId: nullableStr(r.entityId),
    beforeJson: nullableStr(r.beforeJson),
    afterJson: nullableStr(r.afterJson),
    ip: nullableStr(r.ip),
    requestId: nullableStr(r.requestId),
    reason: nullableStr(r.reason),
    createdAt: str(r.createdAt),
  };
}

export async function listAdminAudit(
  params: ListAuditParams = {}
): Promise<Paged<AdminAuditLog>> {
  const query = buildQuery({
    companyId: params.companyId,
    actorUserId: params.actorUserId,
    entityType: params.entityType,
    entityId: params.entityId,
    page: params.page,
    pageSize: params.pageSize,
  });
  const res = await apiFetch<unknown>(`/api/v1/admin/audit${query}`);
  const paged = normalizePaged<unknown>(res, params.page ?? 1, params.pageSize ?? 25);
  return { ...paged, items: paged.items.map(normalizeAuditLog) };
}

// =============================================================================
// Feature flags
// =============================================================================

export interface AdminFeatureFlag {
  key: string;
  description: string;
  isEnabled: boolean;
  rolloutPercent: number;
  audienceJson: string;
}

export interface UpdateAdminFeatureFlagBody {
  isEnabled: boolean;
  rolloutPercent: number;
  audienceJson: string;
}

function normalizeFlag(raw: unknown): AdminFeatureFlag {
  const r = asRecord(raw);
  const rollout = Math.round(num(r.rolloutPercent ?? r.RolloutPercent));
  return {
    key: str(r.key ?? r.Key),
    description: str(r.description ?? r.Description),
    isEnabled: bool(r.isEnabled ?? r.IsEnabled),
    rolloutPercent: Math.max(0, Math.min(100, rollout)),
    audienceJson: jsonStr(r.audienceJson ?? r.AudienceJson, "{}"),
  };
}

export async function listAdminFeatureFlags(): Promise<AdminFeatureFlag[]> {
  const res = await apiFetch<unknown>("/api/v1/admin/feature-flags");
  return normalizeList<unknown>(res).map(normalizeFlag);
}

export async function updateAdminFeatureFlag(
  key: string,
  body: UpdateAdminFeatureFlagBody
): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/feature-flags/${encodeURIComponent(key)}`, {
    method: "PATCH",
    body: JSON.stringify({
      isEnabled: body.isEnabled,
      rolloutPercent: Math.max(0, Math.min(100, Math.round(body.rolloutPercent))),
      audienceJson: body.audienceJson || "{}",
    }),
  });
}

// =============================================================================
// Platform settings
// =============================================================================

export interface AdminSetting {
  key: string;
  valueJson: string;
  description: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

export async function listAdminSettings(): Promise<AdminSetting[]> {
  const res = await apiFetch<unknown>("/api/v1/admin/settings");
  return normalizeList<unknown>(res).map((entry) => {
    const r = asRecord(entry);
    return {
      key: str(r.key),
      valueJson: jsonStr(r.valueJson, ""),
      description: str(r.description),
      updatedAt: nullableStr(r.updatedAt),
      updatedBy: nullableStr(r.updatedBy),
    };
  });
}

export async function updateAdminSetting(
  key: string,
  body: { valueJson: string; description?: string }
): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/settings/${encodeURIComponent(key)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

// =============================================================================
// Health
// =============================================================================

export interface AdminHealthCheck {
  name: string;
  status: string;
  latencyMs: number | null;
  detail: string | null;
}

export interface AdminHealthMetrics {
  apiP95Ms: number;
  errorRatePct: number;
  requests24h: number;
}

export interface AdminHealth {
  status: string;
  checks: AdminHealthCheck[];
  metrics: AdminHealthMetrics;
}

export async function getAdminHealth(): Promise<AdminHealth> {
  const res = await apiFetch<unknown>("/api/v1/admin/health");
  const r = asRecord(unwrapData<unknown>(res));
  const metrics = asRecord(r.metrics);
  return {
    status: str(r.status, "unknown"),
    checks: arr(r.checks).map((entry) => {
      const c = asRecord(entry);
      return {
        name: str(c.name),
        status: str(c.status, "unknown"),
        latencyMs: nullableNum(c.latencyMs),
        detail: nullableStr(c.detail),
      };
    }),
    metrics: {
      apiP95Ms: num(metrics.apiP95Ms),
      errorRatePct: num(metrics.errorRatePct),
      requests24h: num(metrics.requests24h),
    },
  };
}

// =============================================================================
// Formatting helpers
// =============================================================================

const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const numberFormatter = new Intl.NumberFormat("pt-BR");

export function formatBRL(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) return "—";
  return brlFormatter.format(cents / 100);
}

export function formatCompactBRL(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isFinite(cents)) return "—";
  const reais = cents / 100;
  const abs = Math.abs(reais);
  if (abs >= 1_000_000) {
    return `R$ ${(reais / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
  }
  if (abs >= 1000) {
    return `R$ ${(reais / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}k`;
  }
  return brlFormatter.format(reais);
}

export function formatUsd(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return numberFormatter.format(value);
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return `${value.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

/**
 * Taxas podem chegar como fração (0.021) ou já em pontos percentuais (2.1).
 * Frações <= 1 são convertidas para pontos percentuais.
 */
export function formatRatePct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const pct = Math.abs(value) > 0 && Math.abs(value) <= 1 ? value * 100 : value;
  return formatPercent(pct, digits);
}

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("pt-BR");
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelative(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = Date.now() - date.getTime();
  const future = diffMs < 0;
  const abs = Math.abs(diffMs);
  const minutes = Math.floor(abs / 60000);
  if (minutes < 1) return future ? "em instantes" : "agora";
  if (minutes < 60) return future ? `em ${minutes} min` : `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return future ? `em ${hours}h` : `há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return future ? "amanhã" : "ontem";
  if (days < 30) return future ? `em ${days} dias` : `há ${days} dias`;
  return formatDate(value);
}

export function shortId(value?: string | null, length = 8): string {
  if (!value) return "—";
  const cleaned = value.replace(/-/g, "");
  return cleaned.slice(0, length);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

// =============================================================================
// Label / status helpers
// =============================================================================

function normalizeKey(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/[\s_-]+/g, "");
}

export function titleCaseKey(value: string | null | undefined): string {
  const raw = (value ?? "").trim();
  if (!raw) return "—";
  const spaced = raw
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
  return spaced
    .split(" ")
    .map((part) => (part.length > 0 ? part[0].toUpperCase() + part.slice(1).toLowerCase() : part))
    .join(" ");
}

export function companyStatusMeta(status: string | null | undefined): StatusMeta {
  switch (normalizeKey(status)) {
    case "active":
      return { label: "Ativa", tone: "success" };
    case "suspended":
      return { label: "Suspensa", tone: "danger" };
    case "pendingverification":
    case "pending":
      return { label: "Pendente de verificação", tone: "warning" };
    case "deleted":
      return { label: "Excluída", tone: "neutral" };
    case "trial":
    case "trialing":
      return { label: "Em trial", tone: "info" };
    case "delinquent":
    case "overdue":
    case "pastdue":
      return { label: "Inadimplente", tone: "danger" };
    default:
      return { label: titleCaseKey(status), tone: "neutral" };
  }
}

export function subscriptionStatusMeta(status: string | null | undefined): StatusMeta {
  switch (normalizeKey(status)) {
    case "active":
      return { label: "Ativa", tone: "success" };
    case "trialing":
    case "trial":
      return { label: "Em trial", tone: "info" };
    case "pastdue":
    case "overdue":
      return { label: "Em atraso", tone: "warning" };
    case "canceled":
    case "cancelled":
      return { label: "Cancelada", tone: "neutral" };
    case "paused":
      return { label: "Pausada", tone: "neutral" };
    case "expired":
      return { label: "Expirada", tone: "danger" };
    default:
      return { label: titleCaseKey(status), tone: "neutral" };
  }
}

export function userStatusMeta(status: string | null | undefined): StatusMeta {
  switch (normalizeKey(status)) {
    case "active":
      return { label: "Ativo", tone: "success" };
    case "suspended":
      return { label: "Suspenso", tone: "danger" };
    case "pendingverification":
    case "pending":
      return { label: "E-mail pendente", tone: "warning" };
    case "deleted":
      return { label: "Excluído", tone: "neutral" };
    case "invited":
      return { label: "Convidado", tone: "info" };
    default:
      return { label: titleCaseKey(status), tone: "neutral" };
  }
}

export function jobStatusMeta(status: string | null | undefined): StatusMeta {
  switch (normalizeKey(status)) {
    case "published":
    case "active":
    case "open":
      return { label: "Publicada", tone: "success" };
    case "draft":
      return { label: "Rascunho", tone: "neutral" };
    case "paused":
      return { label: "Pausada", tone: "warning" };
    case "closed":
      return { label: "Encerrada", tone: "neutral" };
    case "archived":
      return { label: "Arquivada", tone: "neutral" };
    case "pendingmoderation":
    case "inreview":
    case "review":
    case "moderation":
      return { label: "Em moderação", tone: "warning" };
    case "blocked":
    case "removed":
    case "suspended":
      return { label: "Removida", tone: "danger" };
    default:
      return { label: titleCaseKey(status), tone: "neutral" };
  }
}

export function applicationStatusMeta(status: string | null | undefined): StatusMeta {
  switch (normalizeKey(status)) {
    case "received":
      return { label: "Recebida", tone: "info" };
    case "screening":
      return { label: "Em triagem", tone: "info" };
    case "interview":
      return { label: "Em entrevista", tone: "warning" };
    case "offer":
      return { label: "Proposta", tone: "warning" };
    case "hired":
      return { label: "Contratada", tone: "success" };
    case "rejected":
      return { label: "Rejeitada", tone: "danger" };
    case "withdrawn":
      return { label: "Desistência", tone: "neutral" };
    case "talentpool":
      return { label: "Banco de talentos", tone: "teal" };
    default:
      return { label: titleCaseKey(status), tone: "neutral" };
  }
}

export function invoiceStatusMeta(status: string | null | undefined): StatusMeta {
  switch (normalizeKey(status)) {
    case "pending":
      return { label: "Pendente", tone: "warning" };
    case "paid":
      return { label: "Paga", tone: "success" };
    case "overdue":
      return { label: "Vencida", tone: "danger" };
    case "canceled":
    case "cancelled":
      return { label: "Cancelada", tone: "neutral" };
    case "refunded":
      return { label: "Estornada", tone: "info" };
    default:
      return { label: titleCaseKey(status), tone: "neutral" };
  }
}

export function moderationStatusMeta(status: string | null | undefined): StatusMeta {
  switch (normalizeKey(status)) {
    case "open":
      return { label: "Aberta", tone: "warning" };
    case "reviewing":
    case "inreview":
      return { label: "Em análise", tone: "info" };
    case "resolved":
      return { label: "Resolvida", tone: "success" };
    case "dismissed":
      return { label: "Dispensada", tone: "neutral" };
    default:
      return { label: titleCaseKey(status), tone: "neutral" };
  }
}

export function lgpdStatusMeta(status: string | null | undefined): StatusMeta {
  switch (normalizeKey(status)) {
    case "pending":
      return { label: "Pendente", tone: "warning" };
    case "processing":
    case "inprogress":
      return { label: "Em processamento", tone: "info" };
    case "completed":
      return { label: "Concluída", tone: "success" };
    case "rejected":
      return { label: "Rejeitada", tone: "danger" };
    default:
      return { label: titleCaseKey(status), tone: "neutral" };
  }
}

export function healthStatusMeta(status: string | null | undefined): StatusMeta {
  switch (normalizeKey(status)) {
    case "ok":
    case "healthy":
    case "up":
    case "operational":
      return { label: "Operacional", tone: "success" };
    case "degraded":
    case "warning":
      return { label: "Degradado", tone: "warning" };
    case "down":
    case "unhealthy":
    case "error":
    case "fail":
    case "failed":
      return { label: "Indisponível", tone: "danger" };
    default:
      return { label: titleCaseKey(status), tone: "neutral" };
  }
}

export function moderationEntityLabel(entityType: string | null | undefined): string {
  switch (normalizeKey(entityType)) {
    case "job":
      return "Vaga";
    case "company":
      return "Empresa";
    case "candidatepage":
      return "Página de candidato";
    case "user":
      return "Usuário";
    default:
      return titleCaseKey(entityType);
  }
}

export function lgpdTypeLabel(type: string | null | undefined): string {
  switch (normalizeKey(type)) {
    case "access":
      return "Acesso aos dados";
    case "export":
      return "Portabilidade (JSON/PDF)";
    case "delete":
      return "Exclusão e anonimização";
    case "anonymize":
      return "Anonimização";
    case "correct":
      return "Correção de dados";
    default:
      return titleCaseKey(type);
  }
}

export function workModelLabel(workModel: string | null | undefined): string {
  switch (normalizeKey(workModel)) {
    case "onsite":
      return "Presencial";
    case "hybrid":
      return "Híbrido";
    case "remote":
      return "Remoto";
    default:
      return titleCaseKey(workModel);
  }
}

export function contractTypeLabel(contractType: string | null | undefined): string {
  switch (normalizeKey(contractType)) {
    case "clt":
      return "CLT";
    case "pj":
      return "PJ";
    case "internship":
      return "Estágio";
    case "apprentice":
      return "Jovem aprendiz";
    case "temporary":
      return "Temporário";
    case "freelance":
      return "Freelancer";
    case "cooperative":
      return "Cooperativa";
    default:
      return titleCaseKey(contractType);
  }
}

export function seniorityLabel(seniority: string | null | undefined): string {
  switch (normalizeKey(seniority)) {
    case "estagio":
      return "Estágio";
    case "junior":
      return "Júnior";
    case "pleno":
      return "Pleno";
    case "senior":
      return "Sênior";
    case "especialista":
      return "Especialista";
    case "lideranca":
      return "Liderança";
    default:
      return titleCaseKey(seniority);
  }
}

export function planAudienceLabel(audience: string | null | undefined): string {
  switch (normalizeKey(audience)) {
    case "company":
    case "empresa":
      return "Empresas";
    case "candidate":
    case "candidato":
      return "Candidatos";
    case "both":
      return "Empresas e candidatos";
    default:
      return titleCaseKey(audience);
  }
}

export function billingCycleLabel(cycle: string | null | undefined): string {
  switch (normalizeKey(cycle)) {
    case "monthly":
    case "month":
      return "Mensal";
    case "yearly":
    case "annual":
    case "year":
      return "Anual";
    default:
      return titleCaseKey(cycle);
  }
}

export function roleLabel(role: string | null | undefined): string {
  switch (normalizeKey(role)) {
    case "owner":
      return "Owner";
    case "admin":
      return "Admin";
    case "recruiter":
      return "Recrutador";
    case "viewer":
      return "Visualizador";
    case "candidate":
      return "Candidato";
    case "superadmin":
    case "super_admin":
      return "SuperAdmin";
    case "member":
      return "Membro";
    default:
      return titleCaseKey(role);
  }
}

export function securityEventLabel(action: string | null | undefined): string {
  const raw = (action ?? "").trim();
  if (!raw) return "—";
  return raw;
}

export function parsePlanFeatures(featuresJson: string): string[] {
  try {
    const parsed: unknown = JSON.parse(featuresJson || "[]");
    if (Array.isArray(parsed)) {
      return parsed.map((entry) =>
        typeof entry === "string"
          ? entry
          : entry !== null && typeof entry === "object"
            ? JSON.stringify(entry)
            : String(entry)
      );
    }
    if (parsed !== null && typeof parsed === "object") {
      return Object.entries(parsed as Record<string, unknown>).map(([key, value]) => {
        if (typeof value === "boolean") return `${titleCaseKey(key)}: ${value ? "Sim" : "Não"}`;
        if (value !== null && typeof value === "object") {
          return `${titleCaseKey(key)}: ${JSON.stringify(value)}`;
        }
        return `${titleCaseKey(key)}: ${String(value)}`;
      });
    }
    return [];
  } catch {
    return featuresJson.trim() ? [featuresJson.trim()] : [];
  }
}

export function parsePlanLimits(
  limitsJson: string
): { key: string; label: string; value: string }[] {
  try {
    const parsed: unknown = JSON.parse(limitsJson || "{}");
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
      return Object.entries(parsed as Record<string, unknown>).map(([key, value]) => ({
        key,
        label: titleCaseKey(key),
        value:
          value === null || value === undefined
            ? "—"
            : typeof value === "object"
              ? JSON.stringify(value)
              : String(value),
      }));
    }
    return [];
  } catch {
    return [];
  }
}

export function prettyJson(value: string | null | undefined): string {
  if (!value) return "";
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}

export function isValidJsonObjectOrArray(text: string): boolean {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed !== null && typeof parsed === "object";
  } catch {
    return false;
  }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): boolean {
  return UUID_PATTERN.test((value ?? "").trim());
}
