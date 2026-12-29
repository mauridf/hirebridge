"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  formatNumber,
  prettyJson,
  type AdminTone,
  type StatusMeta,
} from "@/lib/admin-api";

// =============================================================================
// Icons (inline SVG para evitar dependência de nomes específicos)
// =============================================================================

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={cn("size-4 animate-spin", className)}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="m20 20-3.2-3.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

// =============================================================================
// Header / layout primitives
// =============================================================================

export function AdminPageHeader({
  title,
  subtitle,
  breadcrumb,
  actions,
  meta,
}: {
  title: string;
  subtitle?: React.ReactNode;
  breadcrumb?: { label: string; href: string };
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-gutter-md">
      {breadcrumb && (
        <Link
          href={breadcrumb.href}
          className="inline-flex w-fit items-center gap-1.5 font-label text-label-md text-dark-on-surface-variant transition-colors hover:text-dark-primary"
        >
          <span aria-hidden="true">←</span>
          {breadcrumb.label}
        </Link>
      )}
      <div className="flex flex-col gap-gutter-md lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="font-headline text-headline-lg text-dark-on-surface">{title}</h1>
          {subtitle && (
            <p className="mt-1 max-w-3xl font-body text-body-md text-dark-on-surface-variant">
              {subtitle}
            </p>
          )}
          {meta && (
            <div className="mt-1.5 font-body text-body-sm text-dark-on-surface-variant">{meta}</div>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-gutter-sm">{actions}</div>
        )}
      </div>
    </header>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-dark-outline-variant bg-dark-surface-container-low",
        className
      )}
    >
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-dark-outline-variant px-gutter-lg py-gutter-md">
          <div className="min-w-0">
            {title && (
              <h2 className="font-headline text-title-lg text-dark-on-surface">{title}</h2>
            )}
            {description && (
              <p className="mt-0.5 font-body text-body-sm text-dark-on-surface-variant">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("p-gutter-lg", bodyClassName)}>{children}</div>
    </section>
  );
}

export function InfoBanner({
  children,
  tone = "info",
  className,
}: {
  children: React.ReactNode;
  tone?: "info" | "warning" | "danger" | "success";
  className?: string;
}) {
  return (
    <div
      role="note"
      className={cn(
        "rounded-xl border px-gutter-md py-3 font-body text-body-sm",
        tone === "info" && "border-sky-500/30 bg-sky-500/10 text-sky-100",
        tone === "warning" && "border-amber-500/30 bg-amber-500/10 text-amber-100",
        tone === "danger" && "border-rose-500/30 bg-rose-500/10 text-rose-100",
        tone === "success" && "border-emerald-500/30 bg-emerald-500/10 text-emerald-100",
        className
      )}
    >
      {children}
    </div>
  );
}

// =============================================================================
// KPIs
// =============================================================================

const kpiToneClasses: Record<AdminTone | "default", string> = {
  default: "text-dark-on-surface",
  success: "text-emerald-300",
  warning: "text-amber-300",
  danger: "text-rose-300",
  info: "text-sky-300",
  teal: "text-dark-primary",
  coral: "text-coral-500",
  neutral: "text-dark-on-surface",
};

export function KpiCard({
  label,
  value,
  hint,
  tone = "default",
  loading = false,
  icon,
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: AdminTone | "default";
  loading?: boolean;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "flex flex-col gap-1.5 rounded-xl border border-dark-outline-variant bg-dark-surface-container-low p-gutter-lg",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-md uppercase tracking-wide text-dark-on-surface-variant">
          {label}
        </span>
        {icon && (
          <span className="text-dark-primary" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      {loading ? (
        <Skeleton className="h-8 w-28" />
      ) : (
        <p
          className={cn(
            "font-headline text-headline-md tabular-nums",
            kpiToneClasses[tone]
          )}
        >
          {value}
        </p>
      )}
      {hint && !loading && (
        <p className="font-body text-body-sm text-dark-on-surface-variant">{hint}</p>
      )}
      {hint && loading && <Skeleton className="h-3.5 w-36" />}
    </article>
  );
}

// =============================================================================
// Badges
// =============================================================================

const badgeToneClasses: Record<AdminTone, string> = {
  success: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  warning: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  danger: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  info: "border-sky-500/30 bg-sky-500/15 text-sky-300",
  neutral: "border-dark-outline bg-dark-surface-container text-dark-on-surface-variant",
  teal: "border-bridge-500/40 bg-bridge-500/15 text-bridge-100",
  coral: "border-coral-500/40 bg-coral-500/15 text-coral-100",
};

export function Badge({
  tone = "neutral",
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: AdminTone }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-label text-label-sm",
        badgeToneClasses[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ meta, className }: { meta: StatusMeta; className?: string }) {
  return (
    <Badge tone={meta.tone} className={className}>
      {meta.label}
    </Badge>
  );
}

// =============================================================================
// Buttons
// =============================================================================

export type AdminButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "subtle";
export type AdminButtonSize = "sm" | "md";

export function buttonClasses(
  variant: AdminButtonVariant = "secondary",
  size: AdminButtonSize = "sm",
  className?: string
): string {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border font-label transition-colors outline-none focus-visible:ring-2 focus-visible:ring-dark-primary/60 disabled:pointer-events-none disabled:opacity-50",
    size === "sm" ? "h-8 px-3 text-label-md" : "h-9 px-4 text-label-lg",
    variant === "primary" && "border-transparent bg-bridge-500 text-navy-900 hover:bg-bridge-100",
    variant === "secondary" &&
      "border-dark-outline bg-dark-surface-container text-dark-on-surface hover:bg-dark-surface-container-high",
    variant === "ghost" &&
      "border-transparent bg-transparent text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface",
    variant === "danger" &&
      "border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25",
    variant === "subtle" &&
      "border-dark-outline-variant bg-transparent text-dark-primary hover:bg-dark-surface-container",
    className
  );
}

export function AdminButton({
  variant = "secondary",
  size = "sm",
  className,
  loading = false,
  disabled,
  children,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
  loading?: boolean;
}) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

// =============================================================================
// Form fields
// =============================================================================

export const adminInputClasses =
  "h-9 w-full rounded-lg border border-dark-outline bg-dark-surface px-3 font-body text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant/60 outline-none transition-colors focus:border-dark-primary focus-visible:ring-2 focus-visible:ring-dark-primary/40 disabled:cursor-not-allowed disabled:opacity-50";

export const adminSelectClasses =
  "h-9 w-full rounded-lg border border-dark-outline bg-dark-surface px-3 pr-8 font-body text-body-md text-dark-on-surface outline-none transition-colors focus:border-dark-primary focus-visible:ring-2 focus-visible:ring-dark-primary/40 disabled:cursor-not-allowed disabled:opacity-50 [&_option]:bg-dark-surface [&_option]:text-dark-on-surface";

export const adminTextareaClasses =
  "min-h-[88px] w-full rounded-lg border border-dark-outline bg-dark-surface px-3 py-2 font-body text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant/60 outline-none transition-colors focus:border-dark-primary focus-visible:ring-2 focus-visible:ring-dark-primary/40 disabled:cursor-not-allowed disabled:opacity-50";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="font-label text-label-md text-dark-on-surface-variant">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p className="font-body text-body-sm text-dark-on-surface-variant">{hint}</p>
      )}
      {error && (
        <p role="alert" className="font-body text-body-sm text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = "Buscar...",
  label = "Buscar",
  className,
  id,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
  id?: string;
}) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  return (
    <div className={cn("relative min-w-[200px] flex-1", className)}>
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <span
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dark-on-surface-variant"
        aria-hidden="true"
      >
        <SearchIcon />
      </span>
      <input
        id={inputId}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={cn(adminInputClasses, "pl-9")}
      />
    </div>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  className,
  id,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  className?: string;
  id?: string;
  disabled?: boolean;
}) {
  const generatedId = React.useId();
  const selectId = id ?? generatedId;
  return (
    <div className={cn("flex min-w-[150px] flex-col gap-1", className)}>
      <label htmlFor={selectId} className="font-label text-label-sm text-dark-on-surface-variant">
        {label}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={adminSelectClasses}
        disabled={disabled}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function FilterBar({
  children,
  actions,
  className,
}: {
  children: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-dark-outline-variant bg-dark-surface-container-low p-gutter-md lg:flex-row lg:items-end lg:justify-between",
        className
      )}
    >
      <div className="flex flex-1 flex-wrap items-end gap-3">{children}</div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// =============================================================================
// Tables
// =============================================================================

export function TableWrap({
  children,
  className,
  minWidth = 720,
  label,
}: {
  children: React.ReactNode;
  className?: string;
  minWidth?: number;
  label?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-x-auto rounded-xl border border-dark-outline-variant bg-dark-surface-container-low",
        className
      )}
    >
      <table
        className="w-full border-collapse text-left font-body text-body-md text-dark-on-surface [&_tbody_tr:last-child_td]:border-b-0"
        style={{ minWidth }}
        aria-label={label}
      >
        {children}
      </table>
    </div>
  );
}

export function Th({
  className,
  children,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn(
        "whitespace-nowrap border-b border-dark-outline-variant bg-dark-surface-container/40 px-gutter-md py-3 font-label text-label-md uppercase tracking-wide text-dark-on-surface-variant",
        className
      )}
      {...props}
    >
      {children}
    </th>
  );
}

export function Td({
  className,
  children,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn(
        "border-b border-dark-outline-variant/70 px-gutter-md py-3 align-top text-dark-on-surface",
        className
      )}
      {...props}
    >
      {children}
    </td>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  loading = false,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  loading?: boolean;
}) {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const from = total === 0 ? 0 : (page - 1) * safePageSize + 1;
  const to = Math.min(total, page * safePageSize);
  return (
    <nav
      aria-label="Paginação"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="font-body text-body-sm text-dark-on-surface-variant">
        {total === 0
          ? "Nenhum registro"
          : `Mostrando ${formatNumber(from)}–${formatNumber(to)} de ${formatNumber(total)}`}
      </p>
      <div className="flex items-center gap-2">
        <AdminButton
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={loading || page <= 1}
        >
          Anterior
        </AdminButton>
        <span className="font-label text-label-md tabular-nums text-dark-on-surface-variant">
          Página {page} de {totalPages}
        </span>
        <AdminButton
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={loading || page >= totalPages}
        >
          Próxima
        </AdminButton>
      </div>
    </nav>
  );
}

// =============================================================================
// Loading / error / empty states
// =============================================================================

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-dark-surface-container", className)}
    />
  );
}

export function TableSkeleton({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-dark-outline-variant bg-dark-surface-container-low">
      <div className="flex gap-gutter-md border-b border-dark-outline-variant px-gutter-md py-3">
        {Array.from({ length: cols }).map((_, index) => (
          <Skeleton key={index} className="h-3.5 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, row) => (
        <div key={row} className="flex gap-gutter-md border-b border-dark-outline-variant/60 px-gutter-md py-3.5 last:border-b-0">
          {Array.from({ length: cols }).map((_, col) => (
            <Skeleton
              key={col}
              className={cn("h-4 flex-1", col === 0 ? "max-w-44" : "max-w-24")}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4", className)}>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-xl border border-dark-outline-variant bg-dark-surface-container-low p-gutter-lg"
        >
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-7 w-32" />
          <Skeleton className="mt-2 h-3 w-40" />
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="flex flex-col gap-gutter-lg" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <CardsSkeleton count={cards} />
      <TableSkeleton />
    </div>
  );
}

export function LoadingBlock({ label = "Carregando..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 rounded-xl border border-dark-outline-variant bg-dark-surface-container-low p-gutter-xl font-body text-body-md text-dark-on-surface-variant"
    >
      <Spinner />
      {label}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  title = "Não foi possível carregar os dados",
}: {
  message?: string | null;
  onRetry?: () => void;
  title?: string;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-gutter-lg"
    >
      <div>
        <h2 className="font-headline text-title-lg text-rose-200">{title}</h2>
        {message && <p className="mt-1 font-body text-body-md text-rose-100/80">{message}</p>}
      </div>
      {onRetry && (
        <AdminButton variant="secondary" size="sm" onClick={onRetry}>
          Tentar novamente
        </AdminButton>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-dark-outline bg-dark-surface-container-low/50 px-gutter-lg py-10 text-center",
        className
      )}
    >
      <p className="font-title text-title-md text-dark-on-surface">{title}</p>
      {description && (
        <p className="max-w-md font-body text-body-sm text-dark-on-surface-variant">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// =============================================================================
// Modal / ConfirmDialog
// =============================================================================

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const titleId = React.useId();

  React.useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/70"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative z-10 flex max-h-[90vh] w-full flex-col rounded-xl border border-dark-outline bg-dark-surface-container-low text-dark-on-surface shadow-xl",
          size === "sm" && "max-w-md",
          size === "md" && "max-w-lg",
          size === "lg" && "max-w-2xl"
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-dark-outline-variant px-gutter-lg py-gutter-md">
          <div className="min-w-0">
            <h2 id={titleId} className="font-headline text-title-lg text-dark-on-surface">
              {title}
            </h2>
            {description && (
              <p className="mt-1 font-body text-body-sm text-dark-on-surface-variant">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-md p-1 text-dark-on-surface-variant transition-colors hover:bg-dark-surface-container hover:text-dark-on-surface"
          >
            <CloseIcon />
          </button>
        </div>
        {children !== undefined && children !== null && (
          <div className="overflow-y-auto px-gutter-lg py-gutter-md">{children}</div>
        )}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-dark-outline-variant px-gutter-lg py-gutter-md">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  tone = "primary",
  loading = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  loading?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Modal
      open={open}
      onClose={() => {
        if (!loading) onClose();
      }}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <AdminButton variant="ghost" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </AdminButton>
          <AdminButton
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </AdminButton>
        </>
      }
    >
      {children}
    </Modal>
  );
}

// =============================================================================
// Detail helpers
// =============================================================================

export function DetailItem({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5", className)}>
      <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
        {label}
      </dt>
      <dd className="break-words font-body text-body-md text-dark-on-surface">{children}</dd>
    </div>
  );
}

export function JsonBlock({
  value,
  emptyLabel = "Sem dados",
  className,
}: {
  value: string | null | undefined;
  emptyLabel?: string;
  className?: string;
}) {
  if (!value) {
    return <p className="font-body text-body-sm text-dark-on-surface-variant">{emptyLabel}</p>;
  }
  return (
    <pre
      className={cn(
        "max-h-72 overflow-auto rounded-lg border border-dark-outline-variant bg-dark-surface p-3 font-mono text-body-sm whitespace-pre-wrap text-dark-on-surface-variant",
        className
      )}
    >
      {prettyJson(value)}
    </pre>
  );
}

// =============================================================================
// Tabs / Switch
// =============================================================================

export interface AdminTab {
  value: string;
  label: string;
  count?: number;
}

export function AdminTabs({
  tabs,
  value,
  onChange,
  className,
  label,
}: {
  tabs: AdminTab[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  label?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "flex flex-wrap gap-1 rounded-xl border border-dark-outline-variant bg-dark-surface-container-low p-1",
        className
      )}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-label text-label-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-dark-primary/60",
              active
                ? "bg-dark-surface-container-high text-dark-on-surface"
                : "text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
            )}
          >
            {tab.label}
            {typeof tab.count === "number" && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 font-mono text-[11px] tabular-nums",
                  active
                    ? "bg-bridge-500/25 text-bridge-100"
                    : "bg-dark-surface-container text-dark-on-surface-variant"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  disabled = false,
  id,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  id?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-dark-primary/60 disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "border-bridge-500 bg-bridge-500" : "border-dark-outline bg-dark-surface-container"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block size-4 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-[3px]"
        )}
      />
    </button>
  );
}

// =============================================================================
// Client-side exports
// =============================================================================

function triggerDownload(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  if (/[",;\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
) {
  const lines = [
    headers.map(escapeCsvCell).join(";"),
    ...rows.map((row) => row.map(escapeCsvCell).join(";")),
  ];
  triggerDownload(
    filename,
    new Blob([`\uFEFF${lines.join("\r\n")}`], { type: "text/csv;charset=utf-8;" })
  );
}

export function downloadJsonl(filename: string, records: unknown[]) {
  triggerDownload(
    filename,
    new Blob([records.map((record) => JSON.stringify(record)).join("\n")], {
      type: "application/x-ndjson;charset=utf-8;",
    })
  );
}
