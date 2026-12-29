"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  formatBRL,
  getPlanFeatureLabels,
  getPlanLimitLabels,
  listPublicPlans,
  type PublicPlan,
} from "@/lib/public-api";

type BillingCycle = "monthly" | "yearly";
type LoadState = "loading" | "ready" | "error";

function comparePlans(a: PublicPlan, b: PublicPlan): number {
  const aFree = a.priceMonthCents === 0 ? 0 : 1;
  const bFree = b.priceMonthCents === 0 ? 0 : 1;
  if (aFree !== bFree) return aFree - bFree;
  return a.priceMonthCents - b.priceMonthCents;
}

function priceForCycle(plan: PublicPlan, cycle: BillingCycle): number {
  if (cycle === "monthly") return plan.priceMonthCents;
  return plan.priceYearCents > 0 ? plan.priceYearCents : plan.priceMonthCents * 12;
}

function discountPercent(plan: PublicPlan): number {
  if (plan.priceMonthCents <= 0 || plan.priceYearCents <= 0) return 0;
  const full = plan.priceMonthCents * 12;
  const pct = Math.round((1 - plan.priceYearCents / full) * 100);
  return pct > 0 ? pct : 0;
}

function planFeatureItems(plan: PublicPlan): string[] {
  const items = [
    ...getPlanFeatureLabels(plan.featuresJson),
    ...getPlanLimitLabels(plan.limitsJson),
  ];
  return Array.from(new Set(items));
}

function PlansSkeleton({ count }: { count: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]"
    >
      <span className="sr-only">Carregando planos...</span>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-6"
        >
          <div className="h-6 w-1/2 animate-pulse rounded bg-light-surface-container" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-light-surface-container" />
          <div className="h-10 w-1/2 animate-pulse rounded bg-light-surface-container" />
          <div className="flex flex-col gap-2 pt-2">
            <div className="h-3.5 w-full animate-pulse rounded bg-light-surface-container" />
            <div className="h-3.5 w-5/6 animate-pulse rounded bg-light-surface-container" />
            <div className="h-3.5 w-4/6 animate-pulse rounded bg-light-surface-container" />
          </div>
          <div className="mt-2 h-11 w-full animate-pulse rounded-lg bg-light-surface-container" />
        </div>
      ))}
    </div>
  );
}

function PlansError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-danger/30 bg-danger-bg p-5"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          <p className="font-title text-title-md text-navy-900">{message}</p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Verifique sua conexão e tente novamente em instantes.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-light-outline bg-light-surface px-4 font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        Tentar novamente
      </button>
    </div>
  );
}

interface PlanCardProps {
  plan: PublicPlan;
  cycle: BillingCycle;
  highlighted?: boolean;
  ctaLabel: string;
  ctaHref: string;
}

function PlanCard({ plan, cycle, highlighted = false, ctaLabel, ctaHref }: PlanCardProps) {
  const priceCents = priceForCycle(plan, cycle);
  const isFree = priceCents === 0;
  const discount = discountPercent(plan);
  const features = planFeatureItems(plan);
  const monthlyEquivalent = Math.round(priceForCycle(plan, "yearly") / 12);

  return (
    <article
      className={cn(
        "flex h-full flex-col justify-between gap-5 rounded-md bg-light-surface p-6",
        highlighted
          ? "border-2 border-bridge-500 shadow-sm"
          : "border border-light-outline-variant"
      )}
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-headline text-headline-sm text-navy-900">{plan.name}</h3>
          {highlighted && (
            <span className="shrink-0 rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container">
              Mais escolhido
            </span>
          )}
        </div>
        {plan.description && (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {plan.description}
          </p>
        )}
        <p className="mt-2 flex flex-wrap items-baseline gap-1 font-display text-display-md tabular-nums text-navy-900">
          {formatBRL(priceCents, plan.currency)}
          {!isFree && (
            <span className="font-body text-body-sm font-normal text-light-on-surface-variant">
              {cycle === "monthly" ? "/mês" : "/ano"}
            </span>
          )}
        </p>
        {isFree ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Sem cartão de crédito · para sempre
          </p>
        ) : cycle === "yearly" ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Equivale a {formatBRL(monthlyEquivalent, plan.currency)}/mês
            {discount > 0 ? ` · economize ${discount}%` : ""}
          </p>
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Cobrança mensal · cancele quando quiser
          </p>
        )}
      </div>

      {features.length > 0 ? (
        <ul className="flex flex-1 flex-col gap-2.5 font-body text-body-sm text-light-on-surface-variant">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check
                className="mt-0.5 h-4 w-4 shrink-0 text-bridge-700"
                aria-hidden="true"
              />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex-1 font-body text-body-sm text-light-on-surface-variant">
          Consulte os detalhes deste plano na contratação.
        </p>
      )}

      <Link
        href={ctaHref}
        className={cn(
          buttonVariants({ variant: highlighted ? "default" : "outline", size: "lg" }),
          "h-11 w-full px-4 text-label-lg"
        )}
      >
        {ctaLabel}
      </Link>
    </article>
  );
}

export function PlanosClient() {
  const [cycle, setCycle] = React.useState<BillingCycle>("monthly");
  const [companyPlans, setCompanyPlans] = React.useState<PublicPlan[]>([]);
  const [candidatePlans, setCandidatePlans] = React.useState<PublicPlan[]>([]);
  const [companyState, setCompanyState] = React.useState<LoadState>("loading");
  const [candidateState, setCandidateState] = React.useState<LoadState>("loading");
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;

    listPublicPlans("company")
      .then((plans) => {
        if (cancelled) return;
        setCompanyPlans([...plans].sort(comparePlans));
        setCompanyState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setCompanyState("error");
      });

    listPublicPlans("candidate")
      .then((plans) => {
        if (cancelled) return;
        setCandidatePlans([...plans].sort(comparePlans));
        setCandidateState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setCandidateState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = () => {
    setCompanyState("loading");
    setCandidateState("loading");
    setReloadKey((key) => key + 1);
  };

  const annualDiscount = React.useMemo(() => {
    const all = [...companyPlans, ...candidatePlans];
    const discounts = all.map(discountPercent).filter((d) => d > 0);
    return discounts.length > 0 ? Math.max(...discounts) : 20;
  }, [companyPlans, candidatePlans]);

  const comparison = React.useMemo(() => {
    const rows: string[] = [];
    const byPlan = new Map<string, Set<string>>();
    for (const plan of companyPlans) {
      const labels = getPlanFeatureLabels(plan.featuresJson);
      byPlan.set(plan.code, new Set(labels));
      for (const label of labels) {
        if (!rows.includes(label)) rows.push(label);
      }
    }
    return { rows, byPlan };
  }, [companyPlans]);

  return (
    <>
      {/* Hero */}
      <section className="border-b border-light-outline-variant bg-light-surface-container-low py-gutter-xl">
        <div className="mx-auto flex max-w-300 flex-col gap-4 px-gutter-lg">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Sem taxa escondida · cancele quando quiser
          </span>
          <h1 className="max-w-3xl text-balance font-display text-display-md text-navy-900">
            Planos claros em reais, sem taxa escondida
          </h1>
          <p className="max-w-2xl font-body text-body-lg text-light-on-surface-variant">
            Para candidatos, o HireBridge é 100% gratuito no plano Candidato Free. Para
            empresas, comece no plano Free ou teste o Growth por 14 dias sem cartão.
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-gutter-md">
            <div
              role="group"
              aria-label="Ciclo de cobrança dos planos"
              className="inline-flex rounded-full border border-light-outline-variant bg-light-surface p-1"
            >
              <button
                type="button"
                aria-pressed={cycle === "monthly"}
                onClick={() => setCycle("monthly")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-label text-label-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500",
                  cycle === "monthly"
                    ? "bg-navy-900 text-dark-on-surface"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                )}
              >
                Mensal
              </button>
              <button
                type="button"
                aria-pressed={cycle === "yearly"}
                onClick={() => setCycle("yearly")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-label text-label-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500",
                  cycle === "yearly"
                    ? "bg-navy-900 text-dark-on-surface"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                )}
              >
                Anual
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 font-label text-label-sm",
                    cycle === "yearly"
                      ? "bg-bridge-500 text-navy-900"
                      : "bg-light-primary-container text-light-on-primary-container"
                  )}
                >
                  -{annualDiscount}%
                </span>
              </button>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant" aria-live="polite">
              {cycle === "monthly"
                ? "Preços mensais em reais, sem fidelidade."
                : "Cobrança anual com desconto equivalente a até " + annualDiscount + "%."}
            </p>
          </div>
        </div>
      </section>

      {/* Planos para empresas */}
      <section
        id="empresas"
        aria-labelledby="planos-empresas-titulo"
        className="bg-light-surface py-section"
      >
        <div className="mx-auto flex max-w-300 flex-col gap-gutter-xl px-gutter-lg">
          <div className="max-w-2xl">
            <h2
              id="planos-empresas-titulo"
              className="mb-1 font-headline text-headline-lg text-navy-900"
            >
              Planos para empresas
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Publique vagas com landing page profissional, organize o pipeline e contrate
              com apoio de IA explicável.
            </p>
          </div>

          {companyState === "loading" && <PlansSkeleton count={3} />}

          {companyState === "error" && (
            <PlansError
              message="Não foi possível carregar os planos para empresas."
              onRetry={retry}
            />
          )}

          {companyState === "ready" && companyPlans.length === 0 && (
            <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low p-6">
              <p className="font-body text-body-md text-light-on-surface-variant">
                Nenhum plano para empresas está disponível no momento. Fale com nosso time
                comercial para conhecer as condições atuais.
              </p>
              <Link
                href="/contato"
                className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-10 px-4")}
              >
                Falar com vendas
              </Link>
            </div>
          )}

          {companyState === "ready" && companyPlans.length > 0 && (
            <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">
              {companyPlans.map((plan) => {
                const highlighted = plan.code === "growth";
                const isFree = priceForCycle(plan, cycle) === 0;
                const ctaLabel = isFree
                  ? "Começar grátis"
                  : highlighted
                    ? "Testar 14 dias grátis"
                    : `Assinar ${plan.name}`;
                return (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    cycle={cycle}
                    highlighted={highlighted}
                    ctaLabel={ctaLabel}
                    ctaHref={`/cadastro/empresa?plano=${encodeURIComponent(plan.code)}`}
                  />
                );
              })}
            </div>
          )}

          {/* Pagamento Asaas */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface-container-low p-6">
            <div className="flex max-w-2xl items-start gap-3">
              <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-bridge-700" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-sm text-navy-900">
                  Cobrança nacional com NFS-e automática
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Pague com PIX, boleto bancário ou cartão corporativo via Asaas. Cancele
                  quando quiser sem multa.
                </p>
              </div>
            </div>
            <Link
              href="/cadastro/empresa"
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-navy-900 px-5 font-label text-label-lg text-dark-on-surface transition-colors hover:bg-navy-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            >
              Criar conta da empresa
            </Link>
          </div>
        </div>
      </section>

      {/* Planos para candidatos */}
      <section
        id="candidatos"
        aria-labelledby="planos-candidatos-titulo"
        className="border-y border-light-outline-variant bg-light-surface-container-low py-section"
      >
        <div className="mx-auto flex max-w-300 flex-col gap-gutter-xl px-gutter-lg">
          <div className="max-w-2xl">
            <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-coral-100 px-3 py-1 font-label text-label-sm text-light-on-surface">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Para candidatos
            </span>
            <h2
              id="planos-candidatos-titulo"
              className="mb-1 font-headline text-headline-lg text-navy-900"
            >
              Seu perfil e seu currículo ATS sem custo
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Crie seu perfil, gere currículos compatíveis com ATS, acompanhe candidaturas e
              receba propostas. O plano Candidato Free é gratuito para sempre.
            </p>
          </div>

          {candidateState === "loading" && <PlansSkeleton count={2} />}

          {candidateState === "error" && (
            <PlansError
              message="Não foi possível carregar os planos para candidatos."
              onRetry={retry}
            />
          )}

          {candidateState === "ready" && candidatePlans.length === 0 && (
            <div className="rounded-md border border-light-outline-variant bg-light-surface p-6">
              <p className="font-body text-body-md text-light-on-surface-variant">
                Os planos para candidatos estão sendo atualizados. Você pode criar seu perfil
                gratuitamente agora mesmo.
              </p>
            </div>
          )}

          {candidateState === "ready" && candidatePlans.length > 0 && (
            <div className="grid max-w-4xl grid-cols-1 gap-gutter-md md:grid-cols-2">
              {candidatePlans.map((plan) => {
                const isFree = priceForCycle(plan, cycle) === 0;
                return (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    cycle={cycle}
                    highlighted={isFree}
                    ctaLabel={isFree ? "Criar perfil grátis" : `Conhecer ${plan.name}`}
                    ctaHref={
                      isFree
                        ? "/cadastro/candidato"
                        : `/cadastro/candidato?plano=${encodeURIComponent(plan.code)}`
                    }
                  />
                );
              })}
            </div>
          )}

          <div>
            <Link
              href="/cadastro/candidato"
              className="inline-flex items-center gap-1.5 rounded font-label text-label-lg text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            >
              Criar perfil gratuito agora
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Comparação de recursos (empresas) */}
      {companyState === "ready" && companyPlans.length > 1 && comparison.rows.length > 0 && (
        <section
          id="comparacao"
          aria-labelledby="comparacao-titulo"
          className="bg-light-surface py-section"
        >
          <div className="mx-auto flex max-w-300 flex-col gap-gutter-lg px-gutter-lg">
            <div className="max-w-2xl">
              <h2
                id="comparacao-titulo"
                className="mb-1 font-headline text-headline-lg text-navy-900"
              >
                Compare os planos para empresas
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Veja lado a lado quais recursos estão incluídos em cada plano.
              </p>
            </div>

            <div className="overflow-x-auto rounded-md border border-light-outline-variant">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <caption className="sr-only">
                  Comparação de recursos dos planos para empresas do HireBridge
                </caption>
                <thead className="bg-light-surface-container-low">
                  <tr>
                    <th
                      scope="col"
                      className="border-b border-light-outline-variant px-5 py-3.5 font-label text-label-md text-light-on-surface-variant"
                    >
                      Recurso
                    </th>
                    {companyPlans.map((plan) => (
                      <th
                        key={plan.id}
                        scope="col"
                        className="border-b border-light-outline-variant px-5 py-3.5 font-title text-title-md text-navy-900"
                      >
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {comparison.rows.map((row, rowIndex) => (
                    <tr
                      key={row}
                      className={rowIndex % 2 === 1 ? "bg-light-surface-container-low/50" : undefined}
                    >
                      <th
                        scope="row"
                        className="border-b border-light-outline-variant px-5 py-3 font-body text-body-md font-normal text-light-on-surface"
                      >
                        {row}
                      </th>
                      {companyPlans.map((plan) => {
                        const included = comparison.byPlan.get(plan.code)?.has(row) ?? false;
                        return (
                          <td
                            key={`${plan.id}-${row}`}
                            className="border-b border-light-outline-variant px-5 py-3"
                          >
                            {included ? (
                              <>
                                <Check
                                  className="h-4 w-4 text-bridge-700"
                                  aria-hidden="true"
                                />
                                <span className="sr-only">Incluído no plano {plan.name}</span>
                              </>
                            ) : (
                              <>
                                <span aria-hidden="true" className="font-body text-body-md text-light-on-surface-variant">
                                  —
                                </span>
                                <span className="sr-only">Não incluído no plano {plan.name}</span>
                              </>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      <section
        id="faq"
        aria-labelledby="planos-faq-titulo"
        className="border-t border-light-outline-variant bg-light-surface-container-low py-section"
      >
        <div className="mx-auto flex max-w-300 flex-col gap-gutter-lg px-gutter-lg">
          <div className="max-w-2xl">
            <h2
              id="planos-faq-titulo"
              className="mb-1 font-headline text-headline-lg text-navy-900"
            >
              Perguntas frequentes sobre planos
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Não encontrou sua dúvida? Consulte a{" "}
              <Link
                href="/ajuda"
                className="rounded font-label text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              >
                Central de Ajuda
              </Link>{" "}
              ou{" "}
              <Link
                href="/contato"
                className="rounded font-label text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              >
                fale com nosso time
              </Link>
              .
            </p>
          </div>

          <div className="flex max-w-3xl flex-col gap-3">
            {[
              {
                q: "O plano Free é realmente gratuito?",
                a: "Sim. O plano Free custa R$ 0 e permite publicar vagas e usar o pipeline básico sem cartão de crédito. Você só faz upgrade se precisar de mais vagas, membros ou créditos de IA.",
              },
              {
                q: "Como funciona o teste de 14 dias do Growth?",
                a: "Você cria a conta da empresa, escolhe o plano Growth e testa todos os recursos por 14 dias sem informar cartão. Ao final do período, decide se continua no Growth ou volta para o Free.",
              },
              {
                q: "Quais formas de pagamento são aceitas?",
                a: "PIX, boleto bancário e cartão de crédito, processados com segurança via Asaas. A nota fiscal de serviço (NFS-e) é emitida automaticamente após a confirmação do pagamento.",
              },
              {
                q: "Posso cancelar ou trocar o plano da minha empresa a qualquer momento?",
                a: "Sim. Upgrades são aplicados imediatamente com cobrança proporcional via Asaas, e cancelamentos não possuem multa contratual.",
              },
              {
                q: "O HireBridge é gratuito para candidatos?",
                a: "Sim. O plano Candidato Free permite criar perfil, gerar currículos compatíveis com ATS e acompanhar candidaturas sem custo. Planos opcionais com mais créditos de IA podem ser contratados separadamente.",
              },
            ].map((item) => (
              <details
                key={item.q}
                className="group rounded-md border border-light-outline-variant bg-light-surface p-5 open:shadow-sm"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded font-title text-title-md text-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500 [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="shrink-0 font-body text-title-lg leading-none text-bridge-700 transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2.5 font-body text-body-md text-light-on-surface-variant">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
