import Link from "next/link";
import { CheckCircle2, ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";

export default function HomePage() {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="border-b border-light-outline-variant bg-light-surface-container-low py-section">
        <div className="mx-auto grid max-w-300 grid-cols-1 items-center gap-gutter-xl px-gutter-lg lg:grid-cols-12">
          <div className="flex flex-col gap-gutter-lg lg:col-span-7">
            <span className="inline-flex items-center gap-2 self-start rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Feito para PMEs, consultorias de RH e candidatos no Brasil
            </span>
            <h1 className="text-balance font-display text-display-lg text-navy-900">
              Onde talento e oportunidade se encontram.
            </h1>
            <p className="max-w-prose text-pretty font-body text-body-lg text-light-on-surface-variant">
              Publique vagas com página de carreiras profissional, organize candidatos sem planilhas e ajude talentos a gerar currículos legíveis por ATS — tudo com compatibilidade explicável e LGPD desde o primeiro dia.
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md">
              <Link href="/cadastro/empresa" className={buttonVariants({ size: "lg" })}>
                Publicar primeira vaga
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/cadastro/candidato" className={buttonVariants({ size: "lg", variant: "outline" })}>
                Analisar meu currículo
              </Link>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Plano gratuito real para empresas e candidatos · Sem cartão no período de teste de 14 dias
            </p>
          </div>

          <div className="lg:col-span-5">
            <article className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg shadow-sm">
              <header className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface">Compatibilidade explicável</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">Desenvolvedor Backend .NET · Acme Tecnologia</p>
                </div>
                <span className="shrink-0 rounded-full bg-success-bg px-3 py-1 font-label text-label-sm tabular-nums text-light-on-surface">92% compatível</span>
              </header>
              <div className="flex flex-col gap-3">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-body text-body-md text-light-on-surface">Skills técnicas (C#, .NET, SQL)</span>
                    <span className="font-label text-label-md tabular-nums text-bridge-700">Atende (35/35)</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-light-surface-container">
                    <div className="h-2 w-full rounded-full bg-bridge-500" />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-body text-body-md text-light-on-surface">Experiência e senioridade</span>
                    <span className="font-label text-label-md tabular-nums text-bridge-700">Atende (18/20)</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-light-surface-container">
                    <div className="h-2 w-11/12 rounded-full bg-bridge-500" />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-body text-body-md text-light-on-surface">Diferenciais (Kubernetes)</span>
                    <span className="font-label text-label-md tabular-nums text-navy-900">Parcial (7/10)</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-light-surface-container">
                    <div className="h-2 w-2/3 rounded-full bg-coral-500" />
                  </div>
                </div>
              </div>
              <footer className="flex items-center justify-between border-t border-light-outline-variant pt-3">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Score ATS do currículo: <strong className="tabular-nums text-light-on-surface">84/100</strong>
                </span>
                <span className="inline-flex items-center gap-1 font-label text-label-sm text-bridge-700">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  IA transparente
                </span>
              </footer>
            </article>
          </div>
        </div>
      </section>

      {/* Duas experiências */}
      <section id="empresas" className="bg-light-surface py-section">
        <div className="mx-auto max-w-300 px-gutter-lg">
          <div className="mb-gutter-xl max-w-2xl">
            <h2 className="mb-2 font-headline text-headline-lg text-navy-900">Uma ponte completa entre quem contrata e quem busca</h2>
            <p className="font-body text-body-lg text-light-on-surface-variant">Sem ferramentas enterprise pesadas, sem planilhas perdidas no WhatsApp.</p>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-2">
            <article className="flex flex-col justify-between gap-gutter-lg rounded-md bg-navy-900 p-gutter-xl text-dark-on-surface">
              <div className="flex flex-col gap-gutter-md">
                <span className="inline-flex self-start rounded-full bg-dark-primary-container px-3 py-1 font-label text-label-sm text-dark-on-primary-container">Para empresas e consultorias</span>
                <h3 className="font-headline text-headline-md text-dark-on-surface">Da vaga publicada ao contratado, sem perder ninguém no caminho.</h3>
                <ul className="flex flex-col gap-3 font-body text-body-md text-dark-on-surface-variant">
                  <li className="flex items-start gap-2.5"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-dark-primary" /><span>Landing page pública de carreiras pronta em menos de 10 minutos, com SEO e mapa.</span></li>
                  <li className="flex items-start gap-2.5"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-dark-primary" /><span>Processo seletivo em kanban, agendamento de entrevistas com scorecard e propostas formais.</span></li>
                  <li className="flex items-start gap-2.5"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-dark-primary" /><span>Multiempresa nativa para consultorias de RH com isolamento total de dados.</span></li>
                </ul>
              </div>
              <Link href="/cadastro/empresa" className={buttonVariants({ size: "lg" })}>Criar empresa grátis</Link>
            </article>

            <article id="candidatos" className="flex flex-col justify-between gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-xl">
              <div className="flex flex-col gap-gutter-md">
                <span className="inline-flex self-start rounded-full bg-coral-100 px-3 py-1 font-label text-label-sm text-light-on-surface">Para candidatos</span>
                <h3 className="font-headline text-headline-md text-light-on-surface">A ponte entre o seu currículo e a vaga certa.</h3>
                <ul className="flex flex-col gap-3 font-body text-body-md text-light-on-surface-variant">
                  <li className="flex items-start gap-2.5"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-coral-500" /><span>Currículo ATS de uma coluna exportável em PDF e DOCX, sem invenção de experiência.</span></li>
                  <li className="flex items-start gap-2.5"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-coral-500" /><span>Score ATS explicável que mostra exatamente quais palavras-chave e seções ajustar.</span></li>
                  <li className="flex items-start gap-2.5"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-coral-500" /><span>Acompanhamento transparente de cada candidatura e controle total da sua privacidade.</span></li>
                </ul>
              </div>
              <Link href="/cadastro/candidato" className={buttonVariants({ size: "lg", variant: "outline" })}>Criar perfil gratuito</Link>
            </article>
          </div>
        </div>
      </section>

      {/* Vagas em destaque (estático; dinâmico vem do backend) */}
      <section id="vagas" className="border-y border-light-outline-variant bg-light-surface-container-low py-section">
        <div className="mx-auto max-w-300 px-gutter-lg">
          <div className="mb-gutter-lg flex flex-wrap items-end justify-between gap-gutter-md">
            <div>
              <h2 className="mb-1 font-headline text-headline-lg text-navy-900">Vagas em destaque</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">Oportunidades reais com faixa salarial, modelo de trabalho e requisitos claros.</p>
            </div>
            <Link href="/vagas" className="inline-flex items-center gap-1 font-label text-label-lg text-bridge-700 hover:underline">
              Buscar todas as vagas <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-3">
            {[
              { t: "Desenvolvedor Backend .NET", c: "Acme Tecnologia · Híbrido · São Paulo, SP", s: "R$ 8.000 – R$ 12.000 · CLT", tags: ["C# / .NET", "SQL Server"], lvl: "Pleno" },
              { t: "Product Designer", c: "Beta Fintech · Remoto · Brasil", s: "R$ 7.000 – R$ 10.000 · PJ", tags: ["Figma", "Design System"], lvl: "Pleno" },
              { t: "Analista de Gente e Cultura", c: "Consultoria Ponte · Presencial · Curitiba, PR", s: "R$ 4.500 – R$ 6.000 · CLT", tags: ["Recrutamento", "Onboarding"], lvl: "Júnior / Pleno" },
            ].map((j) => (
              <article key={j.t} className="flex h-full flex-col justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-6 shadow-sm">
                <header className="flex flex-col gap-1">
                  <h3 className="font-title text-title-lg text-light-on-surface">{j.t}</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{j.c}</p>
                </header>
                <div className="flex flex-col gap-2">
                  <p className="font-body text-body-md tabular-nums text-light-on-surface">{j.s}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {j.tags.map((tag) => (
                      <span key={tag} className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">{tag}</span>
                    ))}
                  </div>
                </div>
                <footer className="flex items-center justify-between border-t border-light-outline-variant pt-3">
                  <span className="font-body text-body-sm text-light-on-surface-variant">{j.lvl}</span>
                  <Link href="/vagas" className={buttonVariants({ size: "sm" })}>Ver vaga</Link>
                </footer>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Planos resumo */}
      <section id="planos" className="bg-light-surface py-section">
        <div className="mx-auto max-w-300 px-gutter-lg">
          <div className="mb-gutter-xl max-w-2xl">
            <h2 className="mb-2 font-headline text-headline-lg text-navy-900">Planos transparentes em reais</h2>
            <p className="font-body text-body-lg text-light-on-surface-variant">Comece grátis e evolua conforme sua operação cresce. Pagamento via PIX, boleto ou cartão.</p>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-3">
            {[
              { name: "Free", price: "R$ 0", note: "Para começar a contratar", features: ["Até 2 vagas ativas", "Landing page pública da empresa", "Pipeline ATS completo"], cta: "Começar grátis", highlight: false },
              { name: "Growth", price: "R$ 199", suffix: "/mês", note: "14 dias grátis sem cartão", features: ["Até 15 vagas ativas e 10 membros", "Créditos de IA e matching completo", "Relatórios de funil e SLA"], cta: "Testar Growth grátis", highlight: true },
              { name: "Scale", price: "R$ 499", suffix: "/mês", note: "Para consultorias e alta escala", features: ["Vagas ilimitadas e multiempresa", "Domínio próprio na landing page", "Chaves de API e webhooks"], cta: "Ver detalhes do Scale", highlight: false },
            ].map((p) => (
              <article key={p.name} className={`flex flex-col justify-between gap-4 rounded-md p-6 ${p.highlight ? "border-2 border-bridge-500 shadow-sm" : "border border-light-outline-variant"} bg-light-surface`}>
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-headline text-headline-sm text-light-on-surface">{p.name}</h3>
                    {p.highlight && <span className="rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container">Mais popular</span>}
                  </div>
                  <p className="mt-2 font-display text-display-md tabular-nums text-navy-900">
                    {p.price}{p.suffix && <span className="font-body text-body-md text-light-on-surface-variant">{p.suffix}</span>}
                  </p>
                  <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{p.note}</p>
                </div>
                <ul className="flex flex-col gap-2 font-body text-body-md text-light-on-surface-variant">
                  {p.features.map((f) => <li key={f}>• {f}</li>)}
                </ul>
                <Link href="/cadastro/empresa" className={buttonVariants({ variant: p.highlight ? "default" : "outline", className: "w-full" })}>{p.cta}</Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}