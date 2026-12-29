# MASTER_SPECIFICATION_HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Owner:** Sunkanmi Solutions
**SSOT:** este documento é a fonte única de verdade do **produto**. Em divergência com documentos derivados, prevalece aqui — exceto quando o documento indicar explicitamente uma decisão as-built.

---

## Índice

1. [Introdução](#1-introdução)
2. [Visão do Produto](#2-visão-do-produto)
3. [Objetivos](#3-objetivos)
4. [Escopo](#4-escopo)
5. [Problemas que Resolve](#5-problemas-que-resolve)
6. [Personas](#6-personas)
7. [Casos de Uso](#7-casos-de-uso)
8. [Conceitos e Glossário](#8-conceitos-e-glossário)
9. [Arquitetura Geral](#9-arquitetura-geral)
10. [Stack Tecnológica](#10-stack-tecnológica)
11. [Multi-Tenancy](#11-multi-tenancy)
12. [Identidade e Acesso](#12-identidade-e-acesso)
13. [Empresas e Equipe](#13-empresas-e-equipe)
14. [Vagas](#14-vagas)
15. [Landing Pages](#15-landing-pages)
16. [Candidatos](#16-candidatos)
17. [Currículo ATS](#17-currículo-ats)
18. [ATS e Candidaturas](#18-ats-e-candidaturas)
19. [Entrevistas e Propostas](#19-entrevistas-e-propostas)
20. [Matching](#20-matching)
21. [Busca](#21-busca)
22. [Inteligência Artificial](#22-inteligência-artificial)
23. [Analytics](#23-analytics)
24. [Planos e Billing](#24-planos-e-billing)
25. [SuperAdmin](#25-superadmin)
26. [Notificações](#26-notificações)
27. [Integrações](#27-integrações)
28. [Segurança](#28-segurança)
29. [LGPD e Privacidade](#29-lgpd-e-privacidade)
30. [Observabilidade](#30-observabilidade)
31. [Infraestrutura e Deploy](#31-infraestrutura-e-deploy)
32. [Performance e Capacidade](#32-performance-e-capacidade)
33. [SEO e Conteúdo Público](#33-seo-e-conteúdo-público)
34. [Acessibilidade](#34-acessibilidade)
35. [Design System](#35-design-system)
36. [Modelo de Dados](#36-modelo-de-dados)
37. [API](#37-api)
38. [Eventos de Domínio](#38-eventos-de-domínio)
39. [Jobs Assíncronos](#39-jobs-assíncronos)
40. [Estratégia de Testes](#40-estratégia-de-testes)
41. [Roadmap](#41-roadmap)
42. [Riscos](#42-riscos)
43. [Decisões de Arquitetura (ADRs)](#43-decisões-de-arquitetura-adrs)
44. [Documentos Relacionados](#44-documentos-relacionados)

---

## 1. Introdução

O HireBridge é uma plataforma **HRTech SaaS** que conecta empresas e candidatos em um fluxo único: a empresa cria sua página de carreiras, publica vagas, recebe candidaturas e conduz o processo seletivo; o candidato constrói um perfil, gera um currículo compatível com ATS e acompanha cada candidatura.

O produto nasce da necessidade de PMEs e consultorias de RH que não têm acesso a ferramentas enterprise e operam com planilhas, WhatsApp e currículos soltos. O HireBridge entrega o essencial com qualidade: **atração, seleção, currículo, inteligência e dados** — sem complexidade desnecessária.

---

## 2. Visão do Produto

### 2.1 Declaração

> **HireBridge é a ponte entre talento e oportunidade.** Uma plataforma onde a empresa publica vagas com página pública profissional, o candidato constrói um currículo que passa nos filtros automáticos e ambos acompanham cada etapa até a contratação — com dados, IA e privacidade.

### 2.2 Proposta de valor

| Persona | Valor |
|---|---|
| Empresa | Publicar vagas, receber candidatos organizados, contratar mais rápido e medir o funil |
| Gestor multiempresa | Operar várias empresas com isolamento total e troca de contexto |
| Candidato | Perfil profissional, currículo ATS e transparência nas candidaturas |
| SuperAdmin | Cockpit de negócio, risco, receita e conformidade |

### 2.3 Posicionamento

- **Categoria:** HRTech SaaS — recrutamento e seleção.
- **Modelo:** B2B + B2C.
- **Mercado:** PMEs e consultorias de RH no Brasil.
- **Diferencial:** ponte completa (landing page + ATS + currículo ATS + matching explicável) com preço acessível e LGPD by design.
- **Anti-posicionamento:** não é payroll, não é marketplace, não é “IA que contrata sozinha”.

---

## 3. Objetivos

### 3.1 Objetivos de negócio

1. Atingir **R$ 50 mil de MRR** em 12 meses.
2. Ter **150 empresas pagantes** e **20 mil candidatos ativos** no ano 1.
3. Manter **churn mensal de empresa < 3%**.
4. Manter **custo de IA < 5% da receita**.
5. Ser referência em recrutamento para PMEs brasileiras até o ano 3.

### 3.2 Objetivos de produto

1. Empresa publica a primeira vaga em **< 10 minutos**.
2. Candidato gera o primeiro currículo em **< 5 minutos**.
3. **80%** das candidaturas triadas em **48h**.
4. Aumentar o score ATS do candidato em **≥ 15 pontos** com as sugestões.
5. Reduzir o tempo até contratação em **20%** em 6 meses.
6. **Zero** incidente de isolamento entre empresas.

### 3.3 Objetivos técnicos

1. API p95 < 300 ms.
2. Uptime ≥ 99,5% no MVP.
3. Cobertura ≥ 80% no domínio crítico.
4. Deploy reproduzível em < 15 minutos.
5. Nenhum segredo em código ou log.

---

## 4. Escopo

### 4.1 Incluído no MVP

- Identidade, autenticação, MFA, sessões e consentimentos.
- Empresas, endereços, contatos, equipe, convites e multiempresa.
- Vagas completas com pipeline, triagem, benefícios e skills.
- Landing page pública por empresa com SEO, mapa e analytics.
- Perfil de candidato e importação de currículo.
- Currículo ATS com score, templates e exportação.
- Candidaturas, ATS, entrevistas, propostas e banco de talentos.
- Matching explicável, busca e assistente de IA.
- Dashboards de empresa, candidato e SuperAdmin.
- Planos, assinatura, créditos, Asaas e faturas.
- Notificações, auditoria, moderação, feature flags e LGPD.

### 4.2 Não incluído no MVP

- App mobile nativo, chat em tempo real, vídeo nativo.
- Payroll, eSocial, ponto e benefícios.
- Marketplace, afiliados e white-label.
- SSO SAML, multi-região e assinatura eletrônica avançada.
- Background check e testes psicológicos obrigatórios.

### 4.3 Premissas

- O cliente tem navegador moderno e conexão estável.
- O candidato possui e-mail válido.
- A empresa é responsável pela veracidade da vaga.
- O HireBridge é operador de dados; a empresa é controladora dos dados de candidatos que recebe.
- O SuperAdmin é o único com acesso cross-tenant.

### 4.4 Restrições

- Orçamento de infraestrutura inicial baixo (free tiers + Render).
- Equipe pequena (1–3 desenvolvedores).
- Prazo de MVP: 16 semanas.
- Idioma inicial: pt-BR.
- Moeda inicial: BRL.

---

## 5. Problemas que Resolve

### 5.1 Para a empresa

| Problema | Consequência | Solução |
|---|---|---|
| Divulgação fragmentada | Poucos candidatos, link feio | Landing page profissional + SEO |
| Candidatos em planilhas | Perda de contexto e retrabalho | ATS com pipeline e timeline |
| Falta de métrica | Não sabe onde perde candidato | Funil, fontes, SLA e tempo até contratação |
| Ferramenta cara/complexa | Não usa ou usa mal | Plano free e UX simples |
| Múltiplas empresas | Risco de misturar dados | Contexto ativo + RLS |

### 5.2 Para o candidato

| Problema | Consequência | Solução |
|---|---|---|
| Currículo rejeitado por ATS | Sem retorno, frustração | Score ATS + sugestões acionáveis |
| Currículo genérico | Baixa aderência | Tailoring ético por vaga |
| Falta de transparência | Não sabe o status | Timeline de candidatura |
| Vagas incompatíveis | Tempo perdido | Matching explicável e alertas |
| Exposição de dados | Medo de buscar emprego | Privacidade granular |

### 5.3 Para o SuperAdmin

| Problema | Consequência | Solução |
|---|---|---|
| Falta de visão do negócio | Decisão no escuro | Cockpit de MRR, uso e funil |
| Fraude e conteúdo ilegal | Risco jurídico | Moderação e denúncia |
| Custo de IA descontrolado | Margem negativa | Créditos, limites e custo por empresa |
| Risco LGPD | Multa e reputação | Auditoria, retenção e direitos |

---

## 6. Personas

| Persona | Papel | Prioridade |
|---|---|---|
| **Mauricio** | SuperAdmin / fundador | Primária |
| **Renata** | Gestora de vagas em consultoria multiempresa | Primária |
| **Carlos** | Gestor interno de PME | Primária |
| **Ana** | Candidata ativa | Primária |
| **Diego** | Candidato passivo | Secundária |
| **Beatriz** | Recrutadora da equipe | Secundária |
| **Visitante** | Candidato não autenticado | Primária (topo de funil) |

Detalhamento em [documento_HireBridge.md](documento_HireBridge.md#4-personas).

---

## 7. Casos de Uso

| ID | Caso de uso | Ator | Resultado |
|---|---|---|---|
| UC-01 | Cadastrar empresa e publicar primeira vaga | Gestor | Vaga no ar + landing page |
| UC-02 | Candidatar-se vindo da landing page | Visitante | Candidatura registrada |
| UC-03 | Gerir pipeline | Recrutador | Candidato avança de etapa |
| UC-04 | Gerar currículo ATS | Candidato | PDF/DOCX com score |
| UC-05 | Trocar de empresa | Gestor multiempresa | Contexto isolado |
| UC-06 | Moderar vaga denunciada | SuperAdmin | Decisão auditada |
| UC-07 | Exportar dados LGPD | Candidato | Pacote de dados |
| UC-08 | Assinar plano | Owner | Assinatura ativa |
| UC-09 | Buscar talentos | Recrutador | Convite/candidatura |
| UC-10 | Encerrar vaga e contratar | Gestor | Contratação registrada |

Detalhamento em [documento_HireBridge.md](documento_HireBridge.md#9-casos-de-uso).

---

## 8. Conceitos e Glossário

| Termo | Definição |
|---|---|
| **Empresa (Company)** | Tenant de dados. Unidade de isolamento. |
| **Usuário (User)** | Identidade global com e-mail único. |
| **Membership** | Vínculo usuário ↔ empresa com papel. |
| **Contexto ativo** | Empresa selecionada pelo gestor; define escopo de dados. |
| **Candidato** | Usuário com perfil profissional. |
| **Vaga (Job)** | Oportunidade publicada por uma empresa. |
| **Candidatura (Application)** | Vínculo candidato ↔ vaga com estado e timeline. |
| **Etapa (Stage)** | Fase do pipeline (triagem, entrevista etc.). |
| **Pipeline** | Conjunto ordenado de etapas de uma vaga. |
| **Match** | Score de compatibilidade explicável. |
| **Currículo ATS** | Documento gerado a partir do perfil, otimizado para parsers. |
| **Score ATS** | Métrica de legibilidade/aderência de 0–100. |
| **Landing page** | Página pública de carreiras da empresa. |
| **Perfil público** | Página pública opt-in do candidato. |
| **Talent pool** | Banco de talentos com consentimento. |
| **Proposta (Offer)** | Oferta formal de contratação. |
| **SuperAdmin** | Dono do sistema, acesso cross-tenant auditado. |
| **Crédito de IA** | Unidade de consumo de geração/análise. |
| **Intent** | Token que preserva a vaga de interesse após login/cadastro. |

---

## 9. Arquitetura Geral

```mermaid
graph LR
    U[Usuários] --> W[Next.js 16<br/>App Router]
    W --> BFF[BFF · cookies httpOnly]
    BFF --> API[HireBridge.Api<br/>monólito modular]
    API --> PG[(PostgreSQL 17<br/>+ pgvector + RLS)]
    API --> RD[(Redis opcional)]
    API --> S3[(MinIO / R2)]
    API --> AI[AI Gateway]
    AI --> LLM[OpenAI · Groq · Ollama]
    API --> MQ[Outbox + Hangfire]
    WRK[Worker] --> PG
    WRK --> S3
    WRK --> MAIL[E-mail]
```

- **Estilo:** monólito modular com Clean Architecture e DDD tático.
- **Comunicação:** síncrona via HTTP; assíncrona via outbox + jobs.
- **Multi-tenancy:** banco único, `company_id` + RLS.
- **IA:** gateway com abstração de provedor, cache, limites e auditoria.
- **Arquivos:** S3-compatible com URLs assinadas.
- **Busca:** PostgreSQL full-text + pgvector; sem Elasticsearch no MVP.

Detalhamento em [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md).

---

## 10. Stack Tecnológica

| Camada | Tecnologia | Justificativa |
|---|---|---|
| Frontend | Next.js 16, React 19, TypeScript 5, Tailwind 4, shadcn/ui | SSR/SEO, produtividade, design system |
| Estado/dados | TanStack Query, React Hook Form, Zod | Cache, formulários e validação |
| Backend | .NET 10, C# 14, ASP.NET Core, MediatR, FluentValidation | Performance, tipagem, maturidade |
| ORM | EF Core 10 + Dapper para leitura | Produtividade e queries críticas |
| Banco | PostgreSQL 17 + pgvector + pg_trgm + citext | Relacional, vetorial e busca |
| Cache | Redis 7 (opcional) | Sessões, rate limit e cache |
| Storage | MinIO (local) / Cloudflare R2 (prod) | S3-compatible e barato |
| Jobs | Hangfire + outbox transacional | Simplicidade no MVP |
| IA | OpenAI + Groq (fallback) + Ollama (local) | Qualidade, resiliência e custo |
| PDF/DOCX | QuestPDF + OpenXML | Controle e ATS-safe |
| Mapas | Leaflet + OpenStreetMap + Nominatim | Gratuito e suficiente |
| CEP | ViaCEP / BrasilAPI | Padrão brasileiro |
| Pagamentos | Asaas (BR) | PIX, boleto e cartão |
| E-mail | Resend / Brevo / SMTP | Free tier e entregabilidade |
| Observabilidade | Serilog, OpenTelemetry, Seq, Sentry, Grafana Cloud | Diagnóstico e alerta |
| Documentação API | Scalar + OpenAPI 3.0 | Rica e Developer-first |
| Deploy | Docker, Render, GitHub Actions | Baixo custo e simplicidade |

---

## 11. Multi-Tenancy

### 11.1 Modelo

**Shared database, shared schema, discriminator `company_id`.**

```text
users (global)
  └── company_memberships (N:N) ── companies (tenant)
                                      ├── jobs
                                      ├── applications
                                      ├── landing_pages
                                      ├── analytics_events
                                      └── subscriptions
```

### 11.2 Regras

1. Toda tabela operacional tem `company_id NOT NULL`.
2. O token de acesso contém `sub`, `company_id` (quando aplicável) e `role`.
3. O backend valida membership **em toda requisição**, não apenas no login.
4. O EF Core aplica filtro global por `company_id`.
5. O PostgreSQL aplica **RLS** como defesa em profundidade.
6. SuperAdmin usa `app.is_superadmin = true` e auditoria obrigatória.
7. Candidato acessa apenas seus próprios dados; empresas acessam candidatos via candidatura/consentimento.
8. Nenhum endpoint aceita `company_id` do corpo sem validar contra o token.
9. Testes automatizados devem tentar IDOR em todos os recursos.
10. Métricas e relatórios nunca cruzam empresas.

### 11.3 Contexto do gestor multiempresa

```http
POST /api/v1/auth/switch-context
{ "companyId": "..." }
→ 200 { accessToken, company: { id, name, role } }
```

O frontend guarda o contexto em cookie `hb_ctx` (httpOnly) e renova o token. Ao trocar, todo cache de dados da empresa anterior é invalidado.

---

## 12. Identidade e Acesso

### 12.1 Cadastro

- **Candidato:** nome, e-mail, senha, consentimento; perfil mínimo em seguida.
- **Empresa:** nome do responsável, e-mail, senha, nome da empresa; cria company + membership `owner` + trial.
- **Convite:** usuário convidado define senha e aceita termos.

### 12.2 Autenticação

| Item | Decisão |
|---|---|
| Senha | Argon2id, mínimo 10 caracteres, checagem de senhas vazadas |
| Access token | JWT 15 min, assinado RS256 |
| Refresh token | 7 dias, rotativo, hash no banco, revogável |
| Sessão | Cookie httpOnly, Secure, SameSite=Lax |
| MFA | TOTP; obrigatório para SuperAdmin |
| Bloqueio | 5 tentativas → backoff progressivo |
| Recuperação | Token de uso único, 30 min |
| Verificação de e-mail | Obrigatória para publicar/candidatar |
| Logout | Revoga refresh; logout-all revoga todas as sessões |

### 12.3 Papéis

| Papel | Escopo | Descrição |
|---|---|---|
| `superadmin` | Global | Dono do sistema |
| `owner` | Empresa | Titular; billing e exclusão |
| `admin` | Empresa | Gestão completa exceto exclusão/titularidade |
| `recruiter` | Empresa | Vagas, candidaturas, entrevistas |
| `viewer` | Empresa | Leitura |
| `candidate` | Global | Perfil e candidaturas |

### 12.4 Consentimentos

- Termos de uso e política de privacidade (obrigatório).
- Candidatura (obrigatório por vaga).
- Banco de talentos (opcional, com prazo).
- Marketing (opcional).
- Analytics não essencial (opcional).

Cada consentimento registra versão, data, IP e user agent.

---

## 13. Empresas e Equipe

### 13.1 Dados da empresa

| Grupo | Campos |
|---|---|
| Identificação | Razão social, nome fantasia, slug, CNPJ (opcional), segmento, porte |
| Descrição | Sobre, cultura, diferenciais, ano de fundação |
| Contato | Telefone, e-mail, site, LinkedIn, Instagram |
| Endereço | CEP, logradouro, número, complemento, bairro, cidade, UF, país, lat/lng |
| Marca | Logo, capa, cor primária |
| Benefícios | VR/VA, plano de saúde, home office, etc. |
| Verificação | Domínio de e-mail, selo “empresa verificada” (fase 2) |

### 13.2 Equipe

- Convite por e-mail com papel e expiração de 7 dias.
- Aceite cria membership.
- Owner pode transferir titularidade.
- Remoção revoga acesso imediatamente e mantém histórico.
- Limite de membros por plano.

### 13.3 Ciclo de vida

```text
pending_verification → active → suspended → active
                              ↘ deleted (soft)
```

- `suspended`: bloqueia escrita, mantém leitura.
- `deleted`: despublica vagas e landing page; anonimização após 90 dias (exceto obrigações legais).

---

## 14. Vagas

### 14.1 Campos

| Grupo | Campos |
|---|---|
| Identificação | Título, slug, área/departamento, senioridade |
| Descrição | Sobre a vaga, responsabilidades, requisitos, diferenciais |
| Requisitos | Grau de instrução, skills obrigatórias/desejáveis, idiomas, certificações |
| Modelo | Presencial/híbrido/remoto; integral/meio período/noturno/turno/flexível/escala |
| Contrato | CLT/PJ/estágio/aprendiz/temporário/freelancer |
| Localização | Endereço completo ou região remota; lat/lng; múltiplas localizações |
| Remuneração | Faixa mín/máx, moeda, periodicidade, ocultar |
| Benefícios | Lista estruturada + descrição |
| Processo | Etapas, perguntas de triagem, prazo, nº de vagas, urgência |
| Contato | Responsável, e-mail, telefone |
| Inclusão | PcD, política de diversidade, acessibilidade |
| Publicação | Status, visibilidade, canais, agendamento |
| IA | Flags de geração e revisão |

### 14.2 Estados

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> published
    published --> paused
    paused --> published
    published --> closed
    closed --> archived
    draft --> archived
```

| Estado | Visível na landing | Aceita candidatura | Editável |
|---|---|---|---|
| `draft` | Não | Não | Sim |
| `published` | Sim | Sim | Sim |
| `paused` | Com aviso | Não | Sim |
| `closed` | Com aviso | Não | Limitado |
| `archived` | Não | Não | Não |

### 14.3 Publicação

Checklist obrigatório:

- Título e descrição.
- Pelo menos uma skill ou requisito.
- Tipo de contrato, modelo e período.
- Localização (ou região remota).
- Contato do responsável.
- Etapas do pipeline.
- Termos de uso aceitos.

### 14.4 Pipeline padrão

```text
Recebida → Triagem → Entrevista RH → Entrevista Técnica → Proposta → Contratado
```

Cada etapa: nome, tipo, ordem, SLA em dias, responsável, critério de saída.

---

## 15. Landing Pages

### 15.1 Estrutura

| Bloco | Conteúdo |
|---|---|
| Hero | Logo, nome, headline, subheadline, CTA “Ver vagas” |
| Sobre | Descrição, cultura, números |
| Benefícios | Cards |
| Vagas | Lista com filtros e busca |
| Localização | Mapa e endereços |
| Depoimentos | Opcional (fase 2) |
| CTA final | “Não encontrou? Entre no banco de talentos” |
| Rodapé | Links, privacidade, “powered by HireBridge” |

### 15.2 SEO

- URL canônica `/empresas/{slug}`.
- `title`, `description`, `og:image`, `twitter:card`.
- JSON-LD `Organization` e `JobPosting` por vaga.
- Sitemap por empresa.
- `robots.txt` liberando páginas públicas.
- Renderização SSR/ISR; imagem otimizada.

### 15.3 Editor

- Blocos arrastáveis com preview.
- Conteúdo padrão gerado a partir dos dados da empresa.
- Publicação versionada (rascunho vs. publicado).
- Domínio próprio (Scale) com verificação DNS.
- Moderação e denúncia.

### 15.4 Analytics

- Visitas, visitantes únicos, cliques em vaga, candidaturas.
- Origem (direto, busca, social, UTM).
- Conversão por vaga.
- Sem cookies de terceiros; analytics first-party.

---

## 16. Candidatos

### 16.1 Perfil

| Grupo | Campos |
|---|---|
| Pessoal | Nome, e-mail, telefone, data de nascimento (opcional), pronomes (opcional) |
| Localização | CEP, cidade, UF, país, lat/lng, disponibilidade de mudança |
| Profissional | Headline, resumo, área de interesse, senioridade |
| Links | LinkedIn, GitHub, portfólio, site |
| Experiência | Empresa, cargo, período, modelo, descrição, conquistas |
| Formação | Instituição, curso, nível, período, status |
| Skills | Nome, nível, anos, evidência |
| Idiomas | Idioma, proficiência |
| Certificações | Nome, emissor, data, URL |
| Projetos | Nome, descrição, link, tecnologias |
| Preferências | Cargos, localidades, modelo, contrato, salário, disponibilidade |
| Privacidade | Visibilidade, consentimentos |

### 16.2 Completude

```text
completude = (campos preenchidos / campos essenciais) * 100
```

Essenciais: nome, contato, headline, 1 experiência (ou formação se primeiro emprego), 3 skills, preferências. O candidato pode se candidatar com ≥ 40% e completar depois; a empresa vê o percentual.

### 16.3 Importação

- Upload de PDF/DOCX até 10 MB.
- Parsing assistido por IA, com revisão obrigatória.
- Extração de contato, experiências, formação, skills e idiomas.
- Nunca sobrescrever dados sem confirmação.

### 16.4 Privacidade

| Nível | Quem vê |
|---|---|
| `private` | Apenas o candidato e empresas para as quais se candidatou |
| `applied_only` | Empresas com candidatura ativa |
| `public` | Qualquer pessoa com o link (opt-in) |

Dados sensíveis (PcD, gênero, raça) são opcionais, separados e nunca usados em matching.

---

## 17. Currículo ATS

### 17.1 Princípios

1. **Uma coluna**, sem tabelas, caixas de texto, ícones ou foto.
2. **Fonte padrão** (Arial, Calibri, Inter), 10–12 pt.
3. **Títulos convencionais:** Resumo, Experiência, Formação, Skills, Idiomas, Certificações.
4. **Datas consistentes:** `MM/AAAA`.
5. **Contato no topo**, sem cabeçalho/rodapé complexo.
6. **PDF com texto selecionável** e DOCX editável.
7. **Sem invenção:** apenas dados do perfil.

### 17.2 Score ATS

| Dimensão | Peso | O que mede |
|---|---|---|
| Parseabilidade | 25 | Texto extraível, estrutura, seções, contato |
| Palavras-chave | 25 | Aderência à vaga-alvo (skills, cargo, ferramentas) |
| Experiência | 20 | Clareza, datas, conquistas quantificadas |
| Formatação | 15 | Fonte, margens, comprimento, consistência |
| Completude | 15 | Campos essenciais e links |

Faixas: 0–49 crítico · 50–69 atenção · 70–84 bom · 85–100 excelente.

### 17.3 Tailoring ético

- Reordena seções e destaca experiências relevantes.
- Sugere inclusão de skills que o candidato **já possui** e não listou.
- Aponta lacunas (“a vaga pede Kubernetes; você não menciona”).
- Nunca cria experiência, cargo, empresa, formação ou certificação.
- Toda sugestão é revisável e registrada.

### 17.4 Templates

| Template | Uso |
|---|---|
| Clássico | Geral, todas as áreas |
| Compacto | 1 página, júnior |
| Tecnologia | Tech, projetos e stack |
| Executivo | Liderança, resultados |
| Primeiro Emprego | Estágio/aprendiz, formação primeiro |

### 17.5 Exportação

- PDF (QuestPDF), DOCX (OpenXML), preview HTML fiel.
- Nome do arquivo: `curriculo-{nome}-{cargo}.pdf`.
- Metadados limpos; sem scripts.
- Link público opcional com expiração.

---

## 18. ATS e Candidaturas

### 18.1 Fluxo

```mermaid
sequenceDiagram
    participant C as Candidato
    participant W as Web
    participant A as API
    participant E as Empresa
    C->>W: Clica em Candidatar-se
    W->>A: POST /jobs/{id}/applications
    A->>A: Valida vaga, perfil, duplicidade, limites
    A->>A: Cria application + timeline
    A-->>E: Notifica nova candidatura
    A-->>C: Confirma e mostra próximos passos
    E->>A: Move etapa / agenda entrevista
    A-->>C: Notifica mudança
```

### 18.2 Dados da candidatura

- Vaga, candidato, empresa.
- Currículo anexado (versão).
- Carta de apresentação (opcional).
- Respostas de triagem.
- Origem e UTM.
- Match score e breakdown (snapshot).
- Etapa atual, status, SLA.
- Notas internas e timeline.

### 18.3 Estados

```text
received → screening → interview → offer → hired
        ↘ rejected
        ↘ withdrawn
        ↘ talent_pool
```

- `rejected` exige motivo.
- `withdrawn` pelo candidato.
- `talent_pool` exige consentimento.
- `hired` encerra o processo e fecha a vaga se todas as posições forem preenchidas.

### 18.4 Regras

- Uma candidatura por candidato/vaga.
- Reaplicação após desistência permitida uma vez.
- Candidato pode desistir até `offer` aceita.
- Empresa não pode mover candidato sem permissão.
- Toda transição gera evento imutável.
- Candidatura não pode ser excluída; pode ser anonimizada.

### 18.5 Talent pool

- Entrada manual ou automática (candidato não selecionado).
- Requer consentimento e prazo (padrão 12 meses).
- Tags, notas e origem.
- Busca por skills e localização.
- Candidato pode sair a qualquer momento.

---

## 19. Entrevistas e Propostas

### 19.1 Entrevistas

| Campo | Descrição |
|---|---|
| Tipo | Triagem, RH, técnica, painel, final |
| Data/hora | Com fuso |
| Duração | 15–180 min |
| Modalidade | Remota, presencial, telefone |
| Local/link | Endereço ou URL de videoconferência |
| Entrevistadores | 1..N usuários da empresa |
| Status | Agendada, realizada, cancelada, no-show |
| Scorecard | Critérios, notas, comentários |
| Recomendação | Avançar, reter, rejeitar |

- Convocação por e-mail com `.ics`.
- Reagendamento com justificativa.
- Feedback em até 48h após a entrevista.
- Notas são internas; candidato vê apenas status genérico.

### 19.2 Propostas

| Campo | Descrição |
|---|---|
| Cargo | Título da proposta |
| Salário | Valor e periodicidade |
| Benefícios | Lista |
| Contrato | CLT/PJ/etc. |
| Início | Data prevista |
| Validade | Data de expiração |
| Status | Rascunho, enviada, aceita, recusada, expirada |

- Envio gera notificação e e-mail.
- Candidato aceita/recusa com um clique.
- Aceite registra IP, data e hash do conteúdo.
- Proposta aceita move candidatura para `hired`.

---

## 20. Matching

### 20.1 Fórmula

```text
score = 0.35 * skills
      + 0.20 * experiência
      + 0.15 * formação
      + 0.15 * localização/modelo
      + 0.10 * salário
      + 0.05 * idiomas
      + bônus (até 10)
```

- **Hard filters:** skills obrigatórias, autorização de trabalho, localização mandatory, requisito legal.
- **Soft score:** 0–100.
- **Bônus:** indicação, disponibilidade imediata, perfil verificado, empresa followed.
- **Penalidades:** lacuna crítica, salário incompatível, localização distante.
- **Explicação:** cada critério retorna status (`atende`, `parcial`, `não atende`), peso e evidência.

### 20.2 Regras

- Atributos protegidos nunca entram.
- Score é recalculado em mudança de perfil/vaga (job assíncrono).
- Snapshot do score é salvo na candidatura.
- Empresa pode ordenar por score, mas decide manualmente.
- Candidato vê match antes de se candidatar (se logado).
- IA pode explicar, mas não alterar o score.

### 20.3 Qualidade

- Avaliação offline com pares rotulados.
- Métricas: precision@10, recall@50, NDCG.
- Feedback “foi útil?” alimenta calibração.
- Revisão trimestral de pesos.

Detalhamento em [IA_E_MATCHING.md](IA_E_MATCHING.md).

---

## 21. Busca

### 21.1 Vagas

Filtros: texto, localização/raio, modelo, contrato, período, senioridade, área, salário, PcD, empresa, data.

- Full-text com `tsvector` + `pg_trgm`.
- Semântica com `pgvector` para queries naturais.
- Ranking: relevância, recência, salário, match (se logado).
- Paginação por cursor.

### 21.2 Talentos (empresa)

- Apenas perfis com visibilidade compatível.
- Filtros: skills, localização, experiência, formação, idiomas, disponibilidade.
- Contato mascarado até convite aceito.
- Limite por plano.

### 21.3 Empresas

- Nome, segmento, localização, vagas abertas.
- Página pública indexável.

---

## 22. Inteligência Artificial

### 22.1 Casos de uso

| Feature | Entrada | Saída | Revisão |
|---|---|---|---|
| Job description | Título, área, senioridade, skills | Descrição estruturada | Obrigatória |
| Screening questions | Vaga | Perguntas | Obrigatória |
| Resume analysis | Currículo + vaga | Score e sugestões | Candidato decide |
| Match explanation | Score breakdown | Texto explicativo | Automática (informativa) |
| Candidate summary | Perfil + vaga | Resumo para recrutador | Informativa |
| Interview kit | Vaga + perfil | Perguntas e critérios | Obrigatória |
| Cover letter | Perfil + vaga | Carta | Candidato decide |
| Career chat | Contexto do candidato | Orientação | Informativa |
| Bias check | Texto da vaga | Alertas de linguagem | Obrigatória |

### 22.2 Guardrails

1. Nenhuma decisão automatizada de aprovação/reprovação.
2. Atributos protegidos excluídos de prompts e scores.
3. PII minimizada; e-mail/telefone mascarados quando possível.
4. Conteúdo gerado marcado como rascunho.
5. Limite de tokens e custo por requisição.
6. Fallback entre provedores.
7. Log de uso sem armazenar prompt completo com PII.
8. Avaliação humana e feedback.
9. Termos claros sobre limitações.
10. Proibição de deepfake, discriminação e conteúdo ilegal.

### 22.3 Provedores

- OpenAI (principal), Groq (fallback rápido), Ollama (local/offline).
- Abstração `ILlmProvider` com contrato comum.
- Modelos configuráveis por feature.
- Custo registrado por 1K tokens.
- Circuit breaker e timeout de 30s.

### 22.4 Limites

| Plano | Créditos/mês |
|---|---|
| Company Free | 50 |
| Growth | 500 |
| Scale | 3.000 |
| Enterprise | Negociado |
| Candidate Free | 20 |
| Candidate Pro | 200 |

1 crédito = 1 geração/análise. Chat = 1 crédito por mensagem. Falha não consome.

---

## 23. Analytics

### 23.1 Empresa

- Vagas ativas, pausadas, encerradas.
- Candidaturas por vaga, etapa e origem.
- Funil de conversão.
- Tempo médio por etapa e time-to-hire.
- Taxa de contratação e recusa.
- Visitas e conversão da landing page.
- Top skills demandadas vs. ofertadas.
- Diversidade agregada (opt-in, mínimo 5 por grupo).
- Comparativo de períodos.

### 23.2 Candidato

- Completude do perfil.
- Score ATS e evolução.
- Candidaturas por status.
- Visualizações por empresas.
- Matches e lacunas de skills.
- Entrevistas e propostas.
- Vagas salvas e alertas.

### 23.3 SuperAdmin

- MRR, ARR, ARPU, churn, trial → paid.
- Empresas ativas, novas, suspensas.
- Usuários, vagas, candidatos, candidaturas.
- Uso e custo de IA por feature/empresa.
- Top empresas por receita/uso.
- Moderação, denúncias, LGPD.
- Erros, latência, jobs atrasados.
- Cohort de retenção.

### 23.4 Implementação

- Eventos brutos em `analytics_events` (particionado por mês).
- Agregações diárias em `daily_company_metrics` e `daily_platform_metrics`.
- Consultas com janela de 7/30/90/365 dias.
- Cache de 5 min para dashboards.
- Exportação CSV/PDF assíncrona.

---

## 24. Planos e Billing

### 24.1 Planos B2C

| Plano | Preço | Inclui |
|---|---|---|
| **Candidato Free** | R$ 0 | Perfil, 3 currículos, 5 análises ATS/mês, 20 créditos IA, candidaturas ilimitadas |
| **Candidato Pro** | R$ 19,90/mês ou R$ 179/ano | Currículos ilimitados, ATS ilimitado, 200 créditos IA, alertas prioritários, selo Pro, link público |

### 24.2 Planos B2B

| Plano | Preço | Inclui |
|---|---|---|
| **Company Free** | R$ 0 | 1 vaga ativa, 2 usuários, landing page padrão, 50 créditos IA, analytics básico |
| **Growth** | R$ 299/mês ou R$ 2.990/ano | 10 vagas ativas, 5 usuários, ATS completo, landing page, analytics, 500 créditos IA, suporte 24h |
| **Scale** | R$ 899/mês ou R$ 8.990/ano | Vagas ilimitadas (fair use 100), 20 usuários, API/webhooks, domínio próprio, 3.000 créditos IA, SLA 99,9%, suporte 4h |
| **Enterprise** | Sob consulta | SSO, white-label, SLA custom, gerente dedicado, onboarding |

### 24.3 Add-ons

| Item | Preço |
|---|---|
| 100 créditos IA | R$ 29 |
| Vaga em destaque (7 dias) | R$ 99 |
| Onboarding assistido | R$ 1.500 (único) |
| Usuário extra (Growth) | R$ 29/mês |
| Vaga extra (Growth) | R$ 39/mês |

### 24.4 Regras

- Trial de 14 dias no Growth para toda empresa nova.
- Cartão não obrigatório no trial.
- Cobrança via Asaas: PIX, boleto e cartão.
- Upgrade com pró-rata; downgrade no próximo ciclo.
- Cancelamento mantém acesso até o fim do período.
- Inadimplência > 15 dias suspende escrita.
- Créditos não usados não acumulam (exceto add-ons, 90 dias).
- Preços em BRL; impostos conforme legislação.

### 24.5 Webhooks

- `subscription.created`, `subscription.updated`, `subscription.canceled`.
- `payment.confirmed`, `payment.failed`, `payment.refunded`.
- `invoice.created`, `invoice.paid`, `invoice.overdue`.
- Assinatura HMAC-SHA256 + timestamp + idempotência.

---

## 25. SuperAdmin

### 25.1 Cockpit

| Bloco | Métricas |
|---|---|
| Receita | MRR, ARR, ARPU, churn, trial → paid |
| Crescimento | Novas empresas, novos candidatos, vagas, candidaturas |
| Uso | DAU/MAU, vagas ativas, candidaturas/vaga |
| IA | Créditos, custo, latência, falhas, top features |
| Qualidade | Moderação, denúncias, vagas rejeitadas |
| Risco | LGPD, incidentes, empresas suspensas |
| Saúde | Uptime, erros 5xx, fila de jobs, latência p95 |

### 25.2 Poderes

- Ver e editar qualquer empresa/usuário (com auditoria).
- Suspender/reativar empresa.
- Moderar vaga e aplicar punição.
- Alterar plano manualmente.
- Conceder créditos.
- Impersonation **somente leitura**, com justificativa e expiração de 30 min.
- Feature flags.
- Acessar auditoria e logs.
- Exportar relatórios.

### 25.3 Restrições

- Não vê senhas.
- Não altera dados de candidato sem solicitação LGPD.
- Toda ação cross-tenant é auditada.
- Impersonation não permite escrita.
- Ações destrutivas exigem confirmação dupla.

---

## 26. Notificações

| Evento | Candidato | Empresa | Canal |
|---|---|---|---|
| Cadastro concluído | ✅ | ✅ | E-mail |
| Nova candidatura | ✅ | ✅ | In-app + e-mail |
| Mudança de etapa | ✅ | ✅ | In-app |
| Entrevista agendada | ✅ | ✅ | E-mail + in-app |
| Lembrete de entrevista | ✅ | ✅ | E-mail (24h/1h) |
| Proposta enviada | ✅ | ✅ | E-mail + in-app |
| Proposta aceita | ✅ | ✅ | E-mail + in-app |
| Vaga expirando | — | ✅ | E-mail |
| SLA estourado | — | ✅ | In-app |
| Pagamento | ✅ | ✅ | E-mail |
| Solicitação LGPD | ✅ | — | E-mail |

- Preferências por tipo/canal.
- Digest diário/semanal opcional.
- Links diretos com deep link.
- Sem spam; frequência limitada.

---

## 27. Integrações

| Integração | Uso | Fase |
|---|---|---|
| ViaCEP / BrasilAPI | CEP | MVP |
| Nominatim / OpenStreetMap | Geocoding | MVP |
| Leaflet | Mapa | MVP |
| Asaas | Pagamento | MVP |
| Resend / Brevo | E-mail | MVP |
| Cloudflare R2 / MinIO | Arquivos | MVP |
| OpenAI | IA | MVP |
| Groq / Ollama | Fallback IA | MVP |
| Google Calendar | Entrevistas | Fase 2 |
| Microsoft 365 | Entrevistas | Fase 2 |
| Google Maps | Mapa premium | Fase 2 |
| Webhooks/API | Clientes Scale | Fase 2 |
| LinkedIn | Publicação/perfil | Fase 3 |
| Indeed | Publicação | Fase 3 |
| Stripe | Internacional | Fase 3 |

### 27.1 Princípios

- Toda integração externa tem timeout, retry e circuit breaker.
- Nenhuma falha externa derruba o fluxo principal.
- Credenciais cifradas e rotáveis.
- Webhooks assinados e idempotentes.
- Dados enviados a terceiros documentados na política de privacidade.

---

## 28. Segurança

- OWASP ASVS nível 2.
- AuthN com Argon2id + JWT + refresh rotativo + MFA.
- AuthZ RBAC + verificação de recurso + RLS.
- Proteção contra IDOR, CSRF, XSS, SSRF, SQLi e upload malicioso.
- Rate limit por IP, usuário e endpoint.
- Criptografia em trânsito (TLS 1.3) e em repouso (AES-256).
- Segredos em vault/env; rotação.
- Antivírus em uploads (ClamAV).
- CAPTCHA em cadastro/login suspeito.
- Logs sem PII; mascaramento.
- Pentest antes do GA.
- Resposta a incidentes em 72h (ANPD).
- Backup criptografado e testado.

Detalhamento em [SECURITY.md](SECURITY.md).

---

## 29. LGPD e Privacidade

### 29.1 Papéis

- **Controlador:** empresa, para dados de candidatos que recebe.
- **Operador:** HireBridge, para tratamento em nome da empresa.
- **Controlador independente:** HireBridge, para dados de conta, billing e analytics próprios.

### 29.2 Bases legais

| Tratamento | Base |
|---|---|
| Cadastro e execução do serviço | Execução de contrato |
| Candidatura | Consentimento + procedimentos preliminares |
| Banco de talentos | Consentimento |
| Marketing | Consentimento |
| Analytics essencial | Legítimo interesse (dados agregados) |
| Obrigações fiscais | Obrigação legal |
| Segurança e auditoria | Legítimo interesse / obrigação legal |

### 29.3 Direitos

- Confirmação, acesso, correção, anonimização, bloqueio, eliminação, portabilidade, informação e revogação.
- Prazo: 15 dias.
- Canal: `privacidade@hirebridge.com.br`.
- DPO indicado publicamente.

### 29.4 Retenção

| Dado | Prazo |
|---|---|
| Conta ativa | Enquanto ativa |
| Candidatura | 24 meses após encerramento da vaga |
| Currículo | Enquanto a conta existir + 6 meses |
| Banco de talentos | 12 meses (renovável) |
| Logs de auditoria | 2 anos |
| Analytics agregado | 25 meses |
| Financeiro | 5 anos |
| Backup | 30 dias |
| Exclusão de conta | 30 dias de carência + anonimização |

### 29.5 Transferência internacional

- Provedores de IA e nuvem podem processar fora do Brasil.
- Clausulas contratuais e avaliação de fornecedores.
- Informado na política de privacidade.

Detalhamento em [SECURITY.md](SECURITY.md#9-lgpd).

---

## 30. Observabilidade

| Sinal | Ferramenta | Uso |
|---|---|---|
| Logs | Serilog + Seq (local) / Loki | Diagnóstico |
| Métricas | OpenTelemetry + Prometheus/Grafana | Latência, erros, saturação |
| Traces | OpenTelemetry | Fluxo ponta a ponta |
| Erros | Sentry | Exceções e regressões |
| Uptime | Better Stack / UptimeRobot | Disponibilidade |
| Negócio | Cockpit + alertas | MRR, churn, IA |

### 30.1 Alertas

- Erro 5xx > 1% por 5 min.
- p95 > 1s por 10 min.
- Fila de jobs > 100 ou atraso > 15 min.
- Falha de webhook de pagamento.
- Custo de IA > 80% do orçamento.
- Tentativas de acesso cross-tenant.
- Backup falhou.
- Certificado expirando.

### 30.2 Correlação

- `X-Request-Id` em todas as requisições.
- `trace_id` propagado.
- Logs estruturados com `user_id`, `company_id`, `route`, `status`, `duration_ms`.

---

## 31. Infraestrutura e Deploy

### 31.1 Ambientes

| Ambiente | Uso | Dados |
|---|---|---|
| Local | Desenvolvimento | Seed |
| Staging | Homologação | Anonimizados |
| Production | Clientes | Reais |

### 31.2 Topologia MVP (Render)

```text
GitHub → GitHub Actions → Render
  ├── hirebridge-web (Next.js)
  ├── hirebridge-api (.NET)
  ├── hirebridge-worker (.NET)
  ├── PostgreSQL 17
  ├── Cloudflare R2
  └── Resend / OpenAI / Asaas
```

### 31.3 Alternativa VPS

- Docker Compose: Caddy, web, api, worker, postgres, redis, minio.
- Backup para R2.
- Caddy com TLS automático.

### 31.4 CI/CD

1. Lint e typecheck.
2. Testes unitários e de integração.
3. Build de imagens.
4. Migrations em staging.
5. Smoke tests.
6. Deploy com health check.
7. Rollback automático em falha.

### 31.5 Configuração

- 12-factor; env vars.
- Secrets fora do repositório.
- Feature flags para lançamento gradual.
- Migrations versionadas e idempotentes.
- Zero downtime no deploy.

Detalhamento em [DEPLOY.md](DEPLOY.md).

---

## 32. Performance e Capacidade

### 32.1 Metas

| Operação | p95 | p99 |
|---|---|---|
| CRUD API | 300 ms | 800 ms |
| Busca de vagas | 400 ms | 1 s |
| Dashboard | 800 ms | 2 s |
| Geração de PDF | 3 s | 8 s |
| IA (geração) | 8 s | 20 s |

### 32.2 Capacidade ano 2

- 10 mil empresas.
- 100 mil vagas.
- 1 milhão de candidatos.
- 5 milhões de candidaturas.
- 50 milhões de eventos/mês.

### 32.3 Estratégias

- Índices compostos e parciais.
- Paginação por cursor.
- Cache de leitura (Redis/in-memory).
- Agregações pré-calculadas.
- Processamento assíncrono para PDF, IA e e-mail.
- Connection pooling.
- Compressão e CDN para assets.
- Rate limit e backpressure.

---

## 33. SEO e Conteúdo Público

- SSR/ISR nas páginas públicas.
- URLs limpas e canônicas.
- Títulos e descrições únicos.
- Open Graph e Twitter Cards.
- JSON-LD `Organization`, `JobPosting`, `BreadcrumbList`.
- Sitemap dinâmico por empresa e vagas.
- `robots.txt` com áreas privadas bloqueadas.
- Imagens otimizadas (WebP/AVIF).
- Core Web Vitals no orçamento.
- Conteúdo duplicado evitado (canonical).
- Páginas 404 e 410 corretas para vagas encerradas.
- Acessibilidade também favorece SEO.

---

## 34. Acessibilidade

- WCAG 2.2 AA.
- Navegação por teclado em todos os fluxos.
- Foco visível.
- Labels e descrições em formulários.
- Contraste mínimo 4,5:1.
- Textos alternativos.
- Sem dependência de cor.
- Respeito a `prefers-reduced-motion`.
- Legendas em vídeos futuros.
- Testes com leitor de tela (NVDA/VoiceOver).
- Auditoria automatizada (axe) no CI.

---

## 35. Design System

- Tokens de cor, tipografia, espaçamento e sombra.
- Componentes base: Button, Input, Select, Combobox, Dialog, Drawer, Table, Tabs, Badge, Toast, Card, EmptyState, Stepper, Timeline, Kanban.
- Padrões: formulário em etapas, confirmação destrutiva, estado vazio, skeleton, erro recuperável.
- Ícones: Lucide.
- Tema claro; dark mode no app do candidato (fase 2).
- Documentação viva no Storybook (fase 2).
- Contraste e foco testados.

---

## 36. Modelo de Dados

### 36.1 Schemas

`iam`, `company`, `job`, `candidate`, `ats`, `content`, `ai`, `billing`, `analytics`, `notify`, `integration`, `admin`.

### 36.2 Entidades principais

```text
users ──< company_memberships >── companies ──< jobs ──< job_skills
  │                                  │           │
  │                                  │           └──< job_stages
  │                                  ├──< company_addresses
  │                                  ├──< company_pages
  │                                  └──< subscriptions
  │
  └──< candidate_profiles ──< candidate_experiences
          │                ├──< candidate_education
          │                ├──< candidate_skills
          │                ├──< candidate_resumes
          │                └──< applications >── jobs
          │                        │
          │                        ├──< application_events
          │                        ├──< interviews
          │                        └──< offers
          └──< notifications
```

### 36.3 Convenções

- PK `uuid` (v7 para ordenação temporal) ou `bigint` em analytics.
- `created_at`, `updated_at` em UTC.
- Soft delete com `deleted_at`.
- `company_id` obrigatório em tabelas operacionais.
- Enums como `text` + `check` (ou tipos PostgreSQL).
- JSONB para extensões, com schema validado na aplicação.
- Nomes em `snake_case`.
- Migrations versionadas.

Detalhamento e DDL em [MODELAGEM_BANCO.md](MODELAGEM_BANCO.md).

---

## 37. API

### 37.1 Convenções

- Base: `/api/v1`.
- JSON; datas ISO 8601 UTC.
- Autenticação `Bearer` ou cookie httpOnly.
- `X-Request-Id` obrigatório na resposta.
- Paginação: `?page=1&pageSize=20` ou `?cursor=`.
- Erros: RFC 9457 (`application/problem+json`) + `code` estável.
- Idempotência: `Idempotency-Key` em POST crítico.
- Versionamento por path; depreciação com 6 meses.
- OpenAPI 3.0 + Scalar em `/scalar/v1`.

### 37.2 Grupos

Auth · Me · Companies · Members · Invitations · Jobs · Job Skills · Job Stages · Applications · Interviews · Offers · Candidates · Resumes · Skills · Search · Matching · Landing Pages · Public · AI · Analytics · Billing · Admin · Notifications · Uploads · Webhooks · Health.

Detalhamento em [API_REFERENCE.md](API_REFERENCE.md).

---

## 38. Eventos de Domínio

| Evento | Quando | Consumidores |
|---|---|---|
| `UserRegistered` | Cadastro | E-mail, analytics, onboarding |
| `EmailVerified` | Verificação | Liberar publicação/candidatura |
| `CompanyCreated` | Empresa criada | Trial, onboarding, analytics |
| `MembershipInvited` | Convite | E-mail |
| `MembershipAccepted` | Aceite | Auditoria |
| `JobPublished` | Vaga publicada | Landing page, busca, sitemap, matching |
| `JobPaused` | Pausa | Landing page, busca |
| `JobClosed` | Encerrada | Landing page, candidatos, métricas |
| `ApplicationSubmitted` | Candidatura | Notificação, timeline, analytics, matching |
| `ApplicationStageChanged` | Mudança de etapa | Notificação, SLA, analytics |
| `ApplicationRejected` | Reprovação | E-mail, talent pool |
| `InterviewScheduled` | Entrevista | E-mail, calendário |
| `InterviewCompleted` | Feedback | Timeline, analytics |
| `OfferSent` | Proposta | E-mail, notificação |
| `OfferAccepted` | Aceite | Contratação, fechamento, métricas |
| `ResumeGenerated` | Currículo | Analytics, ATS |
| `AiRunCompleted` | IA | Billing, analytics |
| `SubscriptionChanged` | Plano | Limites, feature flags |
| `PaymentConfirmed` | Pagamento | Fatura, acesso |
| `LgpdRequestCreated` | Solicitação | Fila, prazo |
| `CompanySuspended` | Suspensão | Bloqueio, notificação |

### 38.1 Outbox

- Eventos gravados na mesma transação do agregado.
- Worker publica com retry exponencial.
- Idempotência por `event_id`.
- Dead-letter após 10 tentativas.
- Monitoramento de atraso.

---

## 39. Jobs Assíncronos

| Job | Frequência | Função |
|---|---|---|
| `ExpireJobs` | 15 min | Fecha vagas vencidas |
| `RecalculateMatches` | Sob demanda/1h | Atualiza scores |
| `GenerateSitemap` | 1h | Sitemap público |
| `SendEmail` | Contínuo | E-mail transacional |
| `SendDigest` | Diário/semanal | Digest de notificações |
| `ProcessWebhook` | Contínuo | Webhooks de saída |
| `SyncBilling` | 1h | Reconcilia Asaas |
| `PurgeExpiredData` | Diário | Retenção LGPD |
| `AggregateMetrics` | 1h | Métricas diárias |
| `ScanUploads` | Contínuo | Antivírus |
| `ExpireInvitations` | 1h | Convites vencidos |
| `ExpireOffers` | 1h | Propostas vencidas |
| `CleanIdempotencyKeys` | Diário | Limpeza |
| `HealthSnapshot` | 5 min | Saúde do sistema |

---

## 40. Estratégia de Testes

- Unitários: domínio e regras.
- Integração: API + PostgreSQL (Testcontainers).
- Contrato: OpenAPI.
- E2E: Playwright nos fluxos críticos.
- Segurança: IDOR, authz, upload, rate limit.
- Performance: k6 nos endpoints quentes.
- Acessibilidade: axe + manual.
- Cobertura mínima: 80% no domínio; 70% global.

Detalhamento em [TEST_PLAN.md](TEST_PLAN.md).

---

## 41. Roadmap

| Fase | Duração | Entrega |
|---|---|---|
| **Fase 0** | 2 semanas | Fundação, auth, CI/CD, design system |
| **Fase 1** | 6 semanas | MVP: empresa, vaga, landing, candidato, currículo, candidatura |
| **Fase 2** | 6 semanas | ATS completo, entrevistas, propostas, analytics, IA |
| **Fase 3** | 8 semanas | Matching, busca de talentos, billing, SuperAdmin, LGPD |
| **Fase 4** | Contínuo | API, integrações, perfil público, mobile, enterprise |

Detalhamento em [ROADMAP.md](ROADMAP.md) e [PLANO_EXECUCAO_HireBridge.md](PLANO_EXECUCAO_HireBridge.md).

---

## 42. Riscos

| Risco | Mitigação |
|---|---|
| Baixa adoção de empresas | Free tier, onboarding em 10 min, landing page como wedge |
| Baixa confiança de candidatos | Privacidade clara, sem taxa, transparência |
| Concorrência grande | Foco em PME/consultoria, preço, UX |
| IA ruim/enviesada | Guardrails, avaliação, revisão humana |
| Vazamento de dados | RLS, criptografia, pentest, auditoria |
| Custo de IA | Créditos, cache, modelos menores, fallback |
| Dependência de fornecedor | Abstrações e alternativas |
| Complexidade multiempresa | Contexto explícito, testes de isolamento |
| Inadimplência | Asaas, dunning, suspensão suave |
| Escopo crescer demais | MVP congelado, backlog priorizado |

---

## 43. Decisões de Arquitetura (ADRs)

| ID | Decisão | Status |
|---|---|---|
| ARQ-001 | Monólito modular em vez de microsserviços | Aceita |
| ARQ-002 | PostgreSQL único com RLS para multi-tenancy | Aceita |
| ARQ-003 | Next.js BFF com cookies httpOnly | Aceita |
| ARQ-004 | Outbox + Hangfire em vez de RabbitMQ no MVP | Aceita |
| ARQ-005 | pgvector + full-text em vez de Elasticsearch | Aceita |
| ARQ-006 | QuestPDF + OpenXML para documentos | Aceita |
| ARQ-007 | Abstração de provedor de IA com fallback | Aceita |
| ARQ-008 | Render no MVP, VPS como alternativa | Aceita |
| ARQ-009 | Asaas como gateway inicial | Aceita |
| ARQ-010 | OpenStreetMap/Nominatim em vez de Google Maps | Aceita |
| ARQ-011 | Soft delete + anonimização para LGPD | Aceita |
| ARQ-012 | Feature flags para lançamento gradual | Aceita |
| ARQ-013 | Scalar como documentação principal da API | Aceita |
| ARQ-014 | UUID v7 para chaves ordenáveis | Aceita |
| ARQ-015 | Testes de isolamento obrigatórios no CI | Aceita |

---

## 44. Documentos Relacionados

- [README.md](README.md)
- [MARCA_E_IDENTIDADE.md](MARCA_E_IDENTIDADE.md)
- [ANALISE_ESPECIFICACAO_HireBridge.md](ANALISE_ESPECIFICACAO_HireBridge.md)
- [documento_HireBridge.md](documento_HireBridge.md)
- [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md)
- [MODELAGEM_BANCO.md](MODELAGEM_BANCO.md)
- [API_REFERENCE.md](API_REFERENCE.md)
- [SECURITY.md](SECURITY.md)
- [IA_E_MATCHING.md](IA_E_MATCHING.md)
- [TEST_PLAN.md](TEST_PLAN.md)
- [BACKLOG.md](BACKLOG.md)
- [ROADMAP.md](ROADMAP.md)
- [PLANO_EXECUCAO_HireBridge.md](PLANO_EXECUCAO_HireBridge.md)
- [Proposta_Tela_HireBridge.md](Proposta_Tela_HireBridge.md)
- [DEPLOY.md](DEPLOY.md)
- [GUIA_USO_HIREBRIDGE.md](GUIA_USO_HIREBRIDGE.md)
- [CONFORMIDADE_HIREBRIDGE.md](CONFORMIDADE_HIREBRIDGE.md)

---

## 45. Adendo de implementação — itens entregues além da especificação original (2026-12-29)

Esta seção registra funcionalidades implementadas no produto que extrapolam o escopo descrito nas seções anteriores e que passam a fazer parte do contrato oficial. O detalhamento de rotas está em [API_REFERENCE.md](API_REFERENCE.md) §31 e a análise completa em [CONFORMIDADE_HIREBRIDGE.md](CONFORMIDADE_HIREBRIDGE.md).

### 45.1 Conta, sessões e segurança

- Gestão de sessões pelo usuário: listar sessões ativas, revogar sessão individual e encerrar todas (`/auth/sessions`, `/auth/logout-all`).
- Atualização de dados da conta (`GET/PATCH /me`), troca de senha autenticada (`PATCH /me/password`) com revogação das demais sessões.
- Reenvio de verificação de e-mail, desativação de MFA com confirmação de senha e setup de MFA vinculado ao usuário autenticado.
- Refresh token retornado no login/MFA e rotacionado pelo BFF Next (cookies httpOnly `hb_at`, `hb_rt`, `hb_user`).
- Preferências de notificação do usuário (`GET/PUT /me/notification-preferences`) além do endpoint por tipo.

### 45.2 Candidato

- Vagas salvas (`/candidates/me/saved-jobs`), alertas de vagas (`/candidates/me/job-alerts`), matches e recomendações explicáveis (`/candidates/me/matches`, `/candidates/me/recommendations`).
- Perfil público opt-in do candidato: configuração (`/candidates/me/page`), publicação/despublicação e página pública anônima `/p/{slug}` (`GET /public/candidates/{slug}`), com contagem de visualizações e controle de seções/contato.
- Download real de currículo em PDF/DOCX e duplicação; download do currículo anexado à candidatura pela empresa.
- Criação de currículo a partir do perfil (substitui a importação automática enquanto a extração de PDF/DOCX não é entregue).

### 45.3 Empresa, integrações e governança

- Gestão completa da equipe: listar/alterar papel/remover membros e listar/revogar/reenviar convites, com proteção do último owner.
- Endereços: listagem e remoção além da criação; página de locais com busca de CEP.
- Configurações da empresa persistidas: preferências de notificação, política LGPD, dados fiscais para NF-e.
- Domínio próprio da landing page (`POST/DELETE /companies/{companyId}/page/domain`).
- Integrações de calendário/e-mail/mensageria (Google Calendar, Outlook, SMTP, Slack) com conectar/desconectar/sincronizar.
- API keys (criação com exibição única da chave, hash SHA-256, escopos, revogação) e webhooks (CRUD, segredo, entrega de teste, histórico de entregas, replay).
- Exportações analíticas assíncronas do ponto de vista do contrato (`POST /analytics/export`, status, download e histórico), atualmente geradas de forma síncrona em CSV.
- Assinatura: consulta da assinatura atual, uso vs. limites do plano, cancelamento ao fim do período, reativação, faturas e dados fiscais. Checkout utiliza o preço do plano/ciclo.
- Talent pool público na landing (`POST /public/companies/{slug}/talent-pool`) e autocomplete de localidades.

### 45.4 Administração (SuperAdmin)

- Cockpit ampliado (`GET /admin/overview`) com MRR/ARR, churn, série de receita de 12 meses, top empresas, IA, moderação, LGPD e alertas calculados.
- Gestão de empresas, usuários, vagas (moderação com ações auditadas), candidaturas, planos (CRUD), assinaturas, faturas, custos de IA, configurações da plataforma, saúde técnica e criação de casos de moderação.
- Frontend completo da área `/admin` (D01–D20), incluindo configurações globais, integrações/webhooks globais persistidos em `admin.settings` (`global_integrations`) e suporte.

### 45.5 Novos dados persistidos (migração `AddIntegrationsAndExtras`)

- `integration.integration_connections`, `integration.company_api_keys`, `integration.webhooks`, `integration.webhook_deliveries`
- `analytics.analytics_exports`
- `billing.company_fiscal_data`

### 45.6 Fora de escopo mantido (roadmap)

- Importação automática de currículo (extração PDF/DOCX) e storage/upload de arquivos.
- Dispatcher/outbox de entrega HTTP de webhooks e middleware de autenticação por API key.
- Impersonation read-only, comunicações admin, relatórios XLSX/PDF reais, pro-rata de troca de plano e compra de créditos de IA.
