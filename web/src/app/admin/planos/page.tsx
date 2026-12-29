"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  Badge,
  EmptyState,
  ErrorState,
  Field,
  InfoBanner,
  Modal,
  PageSkeleton,
  SelectField,
  adminInputClasses,
  adminTextareaClasses,
} from "@/components/admin/admin-ui";
import { getErrorMessage, useAdminData } from "@/components/admin/hooks";
import {
  createAdminPlan,
  formatBRL,
  listAdminPlans,
  parsePlanFeatures,
  parsePlanLimits,
  planAudienceLabel,
  updateAdminPlan,
  type AdminPlan,
} from "@/lib/admin-api";

const AUDIENCE_OPTIONS = [
  { value: "company", label: "Empresas" },
  { value: "candidate", label: "Candidatos" },
];

interface FormErrors {
  code?: string;
  name?: string;
  priceMonth?: string;
  priceYear?: string;
  limitsJson?: string;
  featuresJson?: string;
  sortOrder?: string;
}

function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

function parseMoneyToCents(raw: string): number | null {
  let text = raw.trim().replace(/^R\$\s*/i, "").replace(/\s/g, "");
  if (!text) return null;
  if (text.includes(",")) text = text.replace(/\./g, "").replace(",", ".");
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

export default function AdminPlanosPage() {
  const { data: plans, loading, refreshing, error, reload } = useAdminData(
    () => listAdminPlans(),
    []
  );

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdminPlan | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [code, setCode] = React.useState("");
  const [audience, setAudience] = React.useState("company");
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [priceMonth, setPriceMonth] = React.useState("");
  const [priceYear, setPriceYear] = React.useState("");
  const [limitsJson, setLimitsJson] = React.useState("{}");
  const [featuresJson, setFeaturesJson] = React.useState("[]");
  const [isActive, setIsActive] = React.useState(true);
  const [sortOrder, setSortOrder] = React.useState("0");
  const [formErrors, setFormErrors] = React.useState<FormErrors>({});

  const openCreate = () => {
    setEditing(null);
    setCode("");
    setAudience("company");
    setName("");
    setDescription("");
    setPriceMonth("");
    setPriceYear("");
    setLimitsJson('{\n  "maxJobs": 25,\n  "aiCredits": 600,\n  "maxMembers": 10\n}');
    setFeaturesJson('[\n  "Vagas ilimitadas",\n  "Acesso à API e Webhooks"\n]');
    setIsActive(true);
    setSortOrder("0");
    setFormErrors({});
    setFormOpen(true);
  };

  const openEdit = (plan: AdminPlan) => {
    setEditing(plan);
    setCode(plan.code);
    setAudience(plan.audience || "company");
    setName(plan.name);
    setDescription(plan.description);
    setPriceMonth(centsToInput(plan.priceMonthCents));
    setPriceYear(centsToInput(plan.priceYearCents));
    setLimitsJson(plan.limitsJson || "{}");
    setFeaturesJson(plan.featuresJson || "[]");
    setIsActive(plan.isActive);
    setSortOrder(String(plan.sortOrder));
    setFormErrors({});
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: FormErrors = {};

    const trimmedCode = code.trim().toLowerCase();
    if (!editing && !/^[a-z0-9][a-z0-9_-]{1,39}$/.test(trimmedCode)) {
      errors.code = "Use letras minúsculas, números, hífen ou underscore (2 a 40 caracteres).";
    }
    if (!name.trim()) errors.name = "Informe o nome do plano.";
    const monthCents = parseMoneyToCents(priceMonth);
    if (monthCents === null) {
      errors.priceMonth = "Informe um valor mensal válido (ex.: 590,00).";
    }
    const yearCents = parseMoneyToCents(priceYear);
    if (yearCents === null) {
      errors.priceYear = "Informe um valor anual válido (ex.: 5900,00).";
    }
    const limitsParsed = parseJson(limitsJson.trim() || "{}");
    if (
      !limitsParsed.ok ||
      limitsParsed.value === null ||
      typeof limitsParsed.value !== "object" ||
      Array.isArray(limitsParsed.value)
    ) {
      errors.limitsJson = 'JSON inválido. Use um objeto, ex.: {"maxJobs": 25}.';
    }
    const featuresParsed = parseJson(featuresJson.trim() || "[]");
    if (
      !featuresParsed.ok ||
      featuresParsed.value === null ||
      typeof featuresParsed.value !== "object"
    ) {
      errors.featuresJson = "JSON inválido. Use um array de textos ou objeto chave/valor.";
    }
    const sortOrderNumber = Number(sortOrder.trim() || "0");
    if (!Number.isFinite(sortOrderNumber)) {
      errors.sortOrder = "Informe um número inteiro.";
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;
    if (monthCents === null || yearCents === null) return;

    setSaving(true);
    try {
      if (editing) {
        await updateAdminPlan(editing.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          priceMonthCents: monthCents,
          priceYearCents: yearCents,
          limitsJson: limitsJson.trim() || "{}",
          featuresJson: featuresJson.trim() || "[]",
          isActive,
          sortOrder: Math.round(sortOrderNumber),
        });
        toast.success("Plano atualizado com sucesso.");
      } else {
        await createAdminPlan({
          code: trimmedCode,
          audience,
          name: name.trim(),
          description: description.trim() || undefined,
          priceMonthCents: monthCents,
          priceYearCents: yearCents,
          limitsJson: limitsJson.trim() || "{}",
          featuresJson: featuresJson.trim() || "[]",
          sortOrder: Math.round(sortOrderNumber),
        });
        toast.success("Plano criado com sucesso.");
      }
      setFormOpen(false);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !plans) {
    return <PageSkeleton cards={3} />;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Gestão de planos"
        subtitle="Crie e edite planos comerciais. Alterações de preço aplicam-se apenas a novas assinaturas; clientes atuais mantêm o valor legado até a renovação."
        actions={
          <>
            <AdminButton variant="ghost" onClick={reload} loading={refreshing}>
              Atualizar
            </AdminButton>
            <AdminButton variant="primary" onClick={openCreate}>
              Novo plano
            </AdminButton>
          </>
        }
      />

      {error && !plans ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          {error && (
            <InfoBanner tone="warning">
              Não foi possível atualizar a lista de planos: {error}
            </InfoBanner>
          )}

          {!plans || plans.length === 0 ? (
            <EmptyState
              title="Nenhum plano cadastrado"
              description="Crie o primeiro plano comercial para começar a vender assinaturas da plataforma."
              action={
                <AdminButton variant="primary" onClick={openCreate}>
                  Criar primeiro plano
                </AdminButton>
              }
            />
          ) : (
            <section
              aria-label="Planos cadastrados"
              className={
                refreshing
                  ? "grid gap-gutter-md opacity-60 transition-opacity lg:grid-cols-2 2xl:grid-cols-3"
                  : "grid gap-gutter-md lg:grid-cols-2 2xl:grid-cols-3"
              }
            >
              {plans.map((plan) => {
                const limits = parsePlanLimits(plan.limitsJson);
                const features = parsePlanFeatures(plan.featuresJson);
                return (
                  <article
                    key={plan.id}
                    className="flex flex-col gap-3 rounded-xl border border-dark-outline-variant bg-dark-surface-container-low p-gutter-lg"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-headline text-title-lg text-dark-on-surface">
                            {plan.name || plan.code}
                          </h2>
                          <Badge tone="info">{planAudienceLabel(plan.audience)}</Badge>
                          <Badge tone={plan.isActive ? "success" : "neutral"}>
                            {plan.isActive ? "Ativo" : "Inativo"}
                          </Badge>
                        </div>
                        <p className="mt-1 font-mono text-body-sm text-dark-on-surface-variant">
                          {plan.code} · ordem {plan.sortOrder}
                        </p>
                      </div>
                      <AdminButton variant="secondary" onClick={() => openEdit(plan)}>
                        Editar
                      </AdminButton>
                    </div>

                    <div>
                      <p className="font-headline text-headline-md tabular-nums text-dark-on-surface">
                        {plan.priceMonthCents > 0 ? (
                          <>
                            {formatBRL(plan.priceMonthCents)}
                            <span className="font-body text-body-sm text-dark-on-surface-variant">
                              {" "}
                              /mês
                            </span>
                          </>
                        ) : (
                          "Sob consulta"
                        )}
                      </p>
                      <p className="font-body text-body-sm text-dark-on-surface-variant">
                        {plan.priceYearCents > 0
                          ? `Anual: ${formatBRL(plan.priceYearCents)}`
                          : "Anual: sob consulta"}
                      </p>
                    </div>

                    {plan.description && (
                      <p className="font-body text-body-md text-dark-on-surface-variant">
                        {plan.description}
                      </p>
                    )}

                    {limits.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {limits.map((limit) => (
                          <span
                            key={limit.key}
                            className="rounded-md border border-dark-outline bg-dark-surface-container px-2 py-0.5 font-body text-body-sm text-dark-on-surface-variant"
                          >
                            {limit.label}: {limit.value}
                          </span>
                        ))}
                      </div>
                    )}

                    {features.length > 0 && (
                      <ul className="flex flex-col gap-1 font-body text-body-sm text-dark-on-surface">
                        {features.map((feature, index) => (
                          <li key={`${feature}-${index}`} className="flex gap-1.5">
                            <span className="text-dark-primary" aria-hidden="true">
                              •
                            </span>
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? `Editar plano: ${editing.name || editing.code}` : "Novo plano"}
        description="Campos em JSON devem ser válidos. Valores em reais (R$)."
        size="lg"
        footer={
          <>
            <AdminButton variant="ghost" onClick={closeForm} disabled={saving}>
              Cancelar
            </AdminButton>
            <AdminButton
              variant="primary"
              type="submit"
              form="plan-form"
              loading={saving}
            >
              {editing ? "Salvar alterações" : "Criar plano"}
            </AdminButton>
          </>
        }
      >
        <form id="plan-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Código do plano"
              htmlFor="plan-code"
              error={formErrors.code}
              hint={editing ? "O código não pode ser alterado." : "Ex.: starter, growth, scale."}
            >
              <input
                id="plan-code"
                type="text"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                disabled={editing !== null}
                placeholder="growth"
                className={adminInputClasses}
                aria-invalid={Boolean(formErrors.code) || undefined}
              />
            </Field>
            <SelectField
              label="Audiência"
              value={audience}
              onChange={setAudience}
              options={AUDIENCE_OPTIONS}
              disabled={editing !== null}
            />
            <Field label="Nome de exibição" htmlFor="plan-name" error={formErrors.name}>
              <input
                id="plan-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Growth"
                className={adminInputClasses}
                aria-invalid={Boolean(formErrors.name) || undefined}
              />
            </Field>
            <Field
              label="Ordem de exibição"
              htmlFor="plan-sort"
              error={formErrors.sortOrder}
              hint="Menor número aparece primeiro."
            >
              <input
                id="plan-sort"
                type="number"
                step={1}
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className={adminInputClasses}
              />
            </Field>
            <Field
              label="Valor mensal (R$)"
              htmlFor="plan-price-month"
              error={formErrors.priceMonth}
            >
              <input
                id="plan-price-month"
                type="text"
                inputMode="decimal"
                value={priceMonth}
                onChange={(event) => setPriceMonth(event.target.value)}
                placeholder="590,00"
                className={adminInputClasses}
                aria-invalid={Boolean(formErrors.priceMonth) || undefined}
              />
            </Field>
            <Field
              label="Valor anual (R$)"
              htmlFor="plan-price-year"
              error={formErrors.priceYear}
            >
              <input
                id="plan-price-year"
                type="text"
                inputMode="decimal"
                value={priceYear}
                onChange={(event) => setPriceYear(event.target.value)}
                placeholder="5900,00"
                className={adminInputClasses}
                aria-invalid={Boolean(formErrors.priceYear) || undefined}
              />
            </Field>
            <Field label="Descrição" htmlFor="plan-description" className="sm:col-span-2">
              <textarea
                id="plan-description"
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Descrição comercial do plano..."
                className={adminTextareaClasses}
              />
            </Field>
            <Field
              label="Limites (limitsJson)"
              htmlFor="plan-limits"
              error={formErrors.limitsJson}
              hint='Objeto JSON. Ex.: {"maxJobs": 25, "aiCredits": 600, "maxMembers": 10}'
            >
              <textarea
                id="plan-limits"
                rows={5}
                value={limitsJson}
                onChange={(event) => setLimitsJson(event.target.value)}
                className={`${adminTextareaClasses} font-mono text-body-sm`}
                spellCheck={false}
                aria-invalid={Boolean(formErrors.limitsJson) || undefined}
              />
            </Field>
            <Field
              label="Recursos (featuresJson)"
              htmlFor="plan-features"
              error={formErrors.featuresJson}
              hint='Array de textos ou objeto chave/valor. Ex.: ["Vagas ilimitadas"]'
            >
              <textarea
                id="plan-features"
                rows={5}
                value={featuresJson}
                onChange={(event) => setFeaturesJson(event.target.value)}
                className={`${adminTextareaClasses} font-mono text-body-sm`}
                spellCheck={false}
                aria-invalid={Boolean(formErrors.featuresJson) || undefined}
              />
            </Field>
            {editing ? (
              <div className="flex items-center gap-2.5 sm:col-span-2">
                <input
                  id="plan-active"
                  type="checkbox"
                  checked={isActive}
                  onChange={(event) => setIsActive(event.target.checked)}
                  className="size-4 accent-[#37BDBD]"
                />
                <label
                  htmlFor="plan-active"
                  className="font-body text-body-md text-dark-on-surface"
                >
                  Plano ativo (visível e disponível para contratação)
                </label>
              </div>
            ) : (
              <p className="font-body text-body-sm text-dark-on-surface-variant sm:col-span-2">
                O plano é criado ativo por padrão. O status pode ser alterado na edição.
              </p>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}
