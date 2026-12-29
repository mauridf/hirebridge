# Proposta de Telas — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Objetivo:** definir a experiência, a arquitetura de informação e o catálogo de telas do HireBridge.

---

## 1. Princípios de UX

1. **Uma ação primária por tela.**
2. **O próximo passo é sempre visível.**
3. **Formulários longos em etapas**, com salvamento automático.
4. **Feedback imediato** (loading, sucesso, erro recuperável).
5. **Nada de jargão técnico** na interface.
6. **Privacidade explícita:** o candidato sabe quem vê o quê.
7. **IA transparente:** selo “gerado por IA”, revisão e desfazer.
8. **Mobile-first** no candidato; **desktop-first** no gestor.
9. **Acessibilidade WCAG 2.2 AA.**
10. **Estados vazios com ação**, nunca telas em branco.

---

## 2. Design system

### 2.1 Tokens

| Token | Valor |
|---|---|
| Primária | `#00A6A6` |
| Primária hover | `#008C8C` |
| Secundária | `#FF6B4A` |
| Texto principal | `#0B1B33` |
| Texto secundário | `#4A5568` |
| Fundo | `#FFFFFF` |
| Fundo suave | `#F7F4EE` |
| Borda | `#E2E8F0` |
| Sucesso | `#1F9D55` |
| Atenção | `#D97706` |
| Erro | `#DC2626` |
| Raio | 8/12/999 px |
| Sombra | `0 1px 3px rgba(11,27,51,.08)` |

### 2.2 Componentes

- Botões: primário, secundário, ghost, destrutivo.
- Inputs: texto, e-mail, senha, telefone, CEP, moeda, select, combobox, multi-select, date, upload.
- Feedback: toast, inline error, banner, skeleton, progress.
- Navegação: sidebar, tabs, breadcrumb, stepper, paginação.
- Dados: table, card, badge, avatar, timeline, kanban, funnel, empty state.
- Overlays: dialog, drawer, popover, tooltip.
- IA: card de sugestão, diff viewer, selo “IA”.

### 2.3 Layouts

| Layout | Uso |
|---|---|
| Público | Marketing, vagas, landing, perfil público |
| Auth | Login, cadastro, reset |
| Candidato | Sidebar enxuta + topbar |
| Empresa | Sidebar com seletor de empresa + topbar |
| Admin | Sidebar escura + cockpit |

---

## 3. Arquitetura de informação

```text
Público
├── Home
├── Vagas
├── Vaga
├── Empresa
├── Perfil público
├── Planos
└── Legal/Ajuda

Auth
├── Entrar
├── Cadastro (candidato/empresa)
├── Recuperar/Redefinir
├── Verificar e-mail
├── Convite
├── Selecionar empresa
└── MFA

Candidato (/app)
├── Início
├── Perfil
├── Currículos
├── Candidaturas
├── Vagas salvas/recomendadas
├── Entrevistas
├── Propostas
├── Privacidade
└── Configurações

Empresa (/empresa)
├── Início
├── Vagas
├── Candidatos
├── Entrevistas
├── Propostas
├── Landing page
├── Empresa
├── Equipe
├── Analytics
├── IA
├── Integrações
├── Plano
└── Configurações

Admin (/admin)
├── Cockpit
├── Empresas
├── Usuários
├── Vagas
├── Candidatos/Candidaturas
├── Planos/Assinaturas/Financeiro
├── IA
├── Moderação
├── LGPD
├── Auditoria
├── Configurações/Flags
└── Saúde/Suporte
```

---

## 4. Papéis e visibilidade

| Persona | Entra em | Vê |
|---|---|---|
| Visitante | Público | Landing, vagas, perfil público |
| Candidato | `/app` | Seus dados e candidaturas |
| Owner | `/empresa` | Tudo da empresa + billing |
| Admin | `/empresa` | Tudo, exceto excluir empresa/billing |
| Recruiter | `/empresa` | Vagas, candidatos, entrevistas |
| Viewer | `/empresa` | Leitura |
| SuperAdmin | `/admin` | Tudo (auditado) |

---

## 5. Catálogo de telas

### 5.1 Público

| ID | Rota | Tela | Descrição | Prioridade |
|---|---|---|---|---|
| P01 | `/` | Home | Proposta de valor, planos, CTA | P0 |
| P02 | `/vagas` | Busca de vagas | Filtros, lista, busca | P0 |
| P03 | `/vagas/{slug}` | Detalhe da vaga | Descrição, empresa, mapa, CTA | P0 |
| P04 | `/empresas/{slug}` | Landing da empresa | Hero, sobre, vagas, mapa | P0 |
| P05 | `/p/{slug}` | Perfil público | Currículo público opt-in | P1 |
| P06 | `/planos` | Planos | B2B e B2C | P0 |
| P07 | `/legal/privacidade` | Privacidade | Política LGPD | P0 |
| P08 | `/legal/termos` | Termos | Termos de uso | P0 |
| P09 | `/ajuda` | Ajuda | FAQ e contato | P1 |
| P10 | `/contato` | Contato | Formulário | P2 |
| P11 | `/404` | Não encontrado | Busca e volta | P0 |
| P12 | `/vagas/{slug}/encerrada` | Vaga encerrada | Explica e sugere similares | P1 |

### 5.2 Auth

| ID | Rota | Tela | Descrição | Prioridade |
|---|---|---|---|---|
| A01 | `/entrar` | Login | E-mail, senha, MFA | P0 |
| A02 | `/cadastro/candidato` | Cadastro candidato | 3 passos | P0 |
| A03 | `/cadastro/empresa` | Cadastro empresa | 4 passos | P0 |
| A04 | `/recuperar-senha` | Recuperar senha | E-mail | P0 |
| A05 | `/redefinir-senha` | Redefinir | Token + nova senha | P0 |
| A06 | `/verificar-email` | Verificar e-mail | Status e reenvio | P0 |
| A07 | `/convite/{token}` | Aceitar convite | Dados + senha | P0 |
| A08 | `/selecionar-empresa` | Selecionar empresa | Multiempresa | P0 |
| A09 | `/2fa` | MFA | Código TOTP | P0 |
| A10 | `/selecionar-perfil` | Selecionar perfil | Candidato/empresa | P1 |

### 5.3 Candidato (`/app`)

| ID | Rota | Tela | Descrição | Prioridade |
|---|---|---|---|---|
| C01 | `/app/inicio` | Dashboard | Completude, candidaturas, matches | P0 |
| C02 | `/app/perfil` | Perfil | Dados pessoais e resumo | P0 |
| C03 | `/app/perfil/experiencias` | Experiências | Lista e formulário | P0 |
| C04 | `/app/perfil/formacao` | Formação | Lista e formulário | P0 |
| C05 | `/app/perfil/skills` | Skills e idiomas | Níveis e anos | P0 |
| C06 | `/app/perfil/preferencias` | Preferências | Cargo, local, salário | P0 |
| C07 | `/app/perfil/privacidade` | Privacidade | Visibilidade e consentimentos | P0 |
| C08 | `/app/curriculos` | Meus currículos | Lista, score, versões | P0 |
| C09 | `/app/curriculos/novo` | Novo currículo | Template e vaga-alvo | P0 |
| C10 | `/app/curriculos/{id}/editor` | Editor | Seções e ordem | P0 |
| C11 | `/app/curriculos/{id}/ats` | Análise ATS | Score e sugestões | P0 |
| C12 | `/app/curriculos/{id}/preview` | Preview | Fiel ao PDF | P0 |
| C13 | `/app/curriculos/importar` | Importar | Upload e revisão | P1 |
| C14 | `/app/candidaturas` | Minhas candidaturas | Lista e status | P0 |
| C15 | `/app/candidaturas/{id}` | Detalhe | Timeline e próximos passos | P0 |
| C16 | `/app/vagas-salvas` | Vagas salvas | Lista | P1 |
| C17 | `/app/recomendadas` | Recomendadas | Match e filtros | P0 |
| C18 | `/app/matches` | Meus matches | Lista explicada | P0 |
| C19 | `/app/alertas` | Alertas | Filtros salvos | P1 |
| C20 | `/app/entrevistas` | Entrevistas | Agenda | P0 |
| C21 | `/app/propostas` | Propostas | Lista | P0 |
| C22 | `/app/propostas/{id}` | Proposta | Detalhe e aceite | P0 |
| C23 | `/app/perfil-publico` | Perfil público | Editor e link | P1 |
| C24 | `/app/privacidade` | Privacidade | Exportar/excluir | P0 |
| C25 | `/app/configuracoes` | Configurações | Conta e notificações | P0 |
| C26 | `/app/ajuda` | Ajuda | FAQ contextual | P1 |

### 5.4 Empresa (`/empresa`)

| ID | Rota | Tela | Descrição | Prioridade |
|---|---|---|---|---|
| E01 | `/empresa/inicio` | Dashboard | Funil, vagas, SLA | P0 |
| E02 | `/empresa/selecionar` | Selecionar empresa | Multiempresa | P0 |
| E03 | `/empresa/vagas` | Vagas | Lista e filtros | P0 |
| E04 | `/empresa/vagas/nova` | Nova vaga | Formulário em etapas | P0 |
| E05 | `/empresa/vagas/{id}/editar` | Editar vaga | Dados e configuração | P0 |
| E06 | `/empresa/vagas/{id}/preview` | Preview | Como o candidato vê | P0 |
| E07 | `/empresa/vagas/{id}/pipeline` | Pipeline | Kanban por etapa | P0 |
| E08 | `/empresa/vagas/{id}/candidatos` | Candidatos | Lista e filtros | P0 |
| E09 | `/empresa/vagas/{id}/configuracoes` | Configurações | Etapas e triagem | P0 |
| E10 | `/empresa/vagas/{id}/metricas` | Métricas | Funil e fontes | P0 |
| E11 | `/empresa/candidatos` | Banco de talentos | Busca e tags | P1 |
| E12 | `/empresa/candidatos/{id}` | Perfil do candidato | Currículo e match | P0 |
| E13 | `/empresa/candidaturas/{id}` | Candidatura | Timeline, notas, ações | P0 |
| E14 | `/empresa/entrevistas` | Agenda | Lista e calendário | P0 |
| E15 | `/empresa/entrevistas/{id}` | Entrevista | Detalhe e scorecard | P0 |
| E16 | `/empresa/propostas` | Propostas | Lista e status | P0 |
| E17 | `/empresa/propostas/{id}` | Proposta | Editor e envio | P0 |
| E18 | `/empresa/landing` | Landing | Visão e status | P0 |
| E19 | `/empresa/landing/editor` | Editor | Blocos e preview | P0 |
| E20 | `/empresa/landing/dominio` | Domínio | DNS e verificação | P2 |
| E21 | `/empresa/empresa/perfil` | Perfil da empresa | Dados e marca | P0 |
| E22 | `/empresa/empresa/locais` | Locais | Endereços e mapa | P1 |
| E23 | `/empresa/equipe` | Equipe | Membros e papéis | P0 |
| E24 | `/empresa/equipe/convites` | Convites | Pendentes e histórico | P0 |
| E25 | `/empresa/analytics` | Analytics | Visão geral | P0 |
| E26 | `/empresa/analytics/vagas` | Analytics por vaga | Comparativo | P1 |
| E27 | `/empresa/analytics/funil` | Funil | Etapas e conversão | P0 |
| E28 | `/empresa/relatorios` | Relatórios | Exportação | P1 |
| E29 | `/empresa/ia` | IA | Assistente e uso | P1 |
| E30 | `/empresa/integracoes` | Integrações | E-mail, calendário | P2 |
| E31 | `/empresa/api` | API | Chaves e webhooks | P2 |
| E32 | `/empresa/plano` | Plano | Assinatura e faturas | P0 |
| E33 | `/empresa/configuracoes` | Configurações | Preferências | P0 |
| E34 | `/empresa/ajuda` | Ajuda | FAQ contextual | P1 |

### 5.5 SuperAdmin (`/admin`)

| ID | Rota | Tela | Descrição | Prioridade |
|---|---|---|---|---|
| D01 | `/admin/cockpit` | Cockpit | MRR, uso, risco | P0 |
| D02 | `/admin/empresas` | Empresas | Lista e filtros | P0 |
| D03 | `/admin/empresas/{id}` | Empresa | Detalhe e ações | P0 |
| D04 | `/admin/usuarios` | Usuários | Lista e filtros | P0 |
| D05 | `/admin/usuarios/{id}` | Usuário | Detalhe e sessões | P0 |
| D06 | `/admin/vagas` | Vagas | Lista global | P0 |
| D07 | `/admin/vagas/{id}` | Vaga | Detalhe e moderação | P0 |
| D08 | `/admin/candidatos` | Candidatos | Lista global | P1 |
| D09 | `/admin/candidaturas` | Candidaturas | Lista global | P1 |
| D10 | `/admin/planos` | Planos | CRUD | P0 |
| D11 | `/admin/assinaturas` | Assinaturas | Lista e status | P0 |
| D12 | `/admin/financeiro` | Financeiro | Faturas e receita | P0 |
| D13 | `/admin/ia` | IA | Uso e custo | P0 |
| D14 | `/admin/moderacao` | Moderação | Fila e denúncias | P0 |
| D15 | `/admin/lgpd` | LGPD | Solicitações e prazos | P0 |
| D16 | `/admin/auditoria` | Auditoria | Busca e detalhe | P0 |
| D17 | `/admin/configuracoes` | Configurações | Plataforma | P0 |
| D18 | `/admin/feature-flags` | Flags | Rollout | P1 |
| D19 | `/admin/saude` | Saúde | Jobs, erros, latência | P0 |
| D20 | `/admin/suporte` | Suporte | Tickets | P2 |

**Total:** 101 telas catalogadas.

---

## 6. Fluxos E2E

### 6.1 Empresa publica vaga

```text
Cadastro → Empresa (CEP/mapa) → Trial → Nova vaga (4 passos) → Preview
→ Publicar → Landing no ar → Copiar link → Compartilhar
```

### 6.2 Candidato vindo da landing

```text
Link → Landing → Vaga → Candidatar-se → Cadastro/Login (intent)
→ Volta à vaga → Perfil mínimo → Currículo → Candidatura → Dashboard
```

### 6.3 Recrutador conduz processo

```text
Dashboard → Vaga → Pipeline → Candidato → Nota → Entrevista
→ Scorecard → Proposta → Contratação
```

### 6.4 Candidato gera currículo ATS

```text
Perfil → Currículos → Novo → Template → Vaga-alvo → Análise
→ Sugestões → Preview → Exportar PDF/DOCX
```

### 6.5 Gestor multiempresa

```text
Login → Seletor de empresa → Dashboard A → Trocar para B
→ Dashboard B (dados isolados)
```

### 6.6 SuperAdmin

```text
Login + MFA → Cockpit → Moderação → Empresa → Auditoria
```

---

## 7. Wireframes textuais

### 7.1 Landing da empresa (P04)

```text
┌──────────────────────────────────────────────────────────────┐
│ [Logo] Acme                         [Vagas] [Sobre] [Contato]│
├──────────────────────────────────────────────────────────────┤
│                                                              │
│   Construa o futuro com a gente                              │
│   Tecnologia que conecta pessoas e resultados.               │
│                                                              │
│   [ Ver vagas abertas ]   [ Conhecer a empresa ]             │
│                                                              │
│   📍 São Paulo, SP · 120 colaboradores · Tecnologia          │
├──────────────────────────────────────────────────────────────┤
│  Sobre a Acme                                                │
│  ─────────────                                               │
│  Texto da empresa...                                         │
├──────────────────────────────────────────────────────────────┤
│  Benefícios                                                  │
│  [VR] [Saúde] [Home office] [Gympass]                        │
├──────────────────────────────────────────────────────────────┤
│  Vagas abertas (8)                    [Buscar] [Filtros]     │
│  ┌────────────────────────┐ ┌────────────────────────┐       │
│  │ Backend .NET           │ │ Product Designer       │       │
│  │ Híbrido · São Paulo    │ │ Remoto · Brasil        │       │
│  │ R$ 8–12k · CLT         │ │ R$ 7–10k · PJ          │       │
│  │ [Ver vaga]             │ │ [Ver vaga]             │       │
│  └────────────────────────┘ └────────────────────────┘       │
├──────────────────────────────────────────────────────────────┤
│  📍 Onde estamos                                             │
│  [ mapa ]                                                    │
├──────────────────────────────────────────────────────────────┤
│  Não encontrou? Entre no banco de talentos.                  │
│  [ Quero ser avisado ]                                       │
├──────────────────────────────────────────────────────────────┤
│  Powered by HireBridge · Privacidade · Termos                │
└──────────────────────────────────────────────────────────────┘
```

### 7.2 Detalhe da vaga (P03)

```text
┌──────────────────────────────────────────────────────────────┐
│ ← Voltar para a empresa                    [Compartilhar]    │
├──────────────────────────────────────────────────────────────┤
│ Desenvolvedor Backend .NET                                   │
│ Acme · Híbrido · São Paulo, SP · CLT · Pleno                 │
│ R$ 8.000 – R$ 12.000                                         │
│                                                              │
│ [ Candidatar-se ]   [ Salvar ]                               │
├──────────────────────────────────────────────────────────────┤
│ Sobre a vaga                                                 │
│ Texto...                                                     │
│                                                              │
│ Responsabilidades                                            │
│ • ...                                                        │
│                                                              │
│ Requisitos                                                   │
│ • C# / .NET (3+ anos)                                        │
│ • SQL Server                                                 │
│ • Inglês intermediário                                       │
│                                                              │
│ Diferenciais                                                 │
│ • Azure, Kubernetes                                          │
│                                                              │
│ Benefícios                                                   │
│ • Plano de saúde, VR, home office                            │
├──────────────────────────────────────────────────────────────┤
│ 📍 Localização                                               │
│ [ mapa ]                                                     │
├──────────────────────────────────────────────────────────────┤
│ Sobre a Acme                                  [Ver empresa]  │
├──────────────────────────────────────────────────────────────┤
│ [ Candidatar-se ]                                            │
└──────────────────────────────────────────────────────────────┘
```

### 7.3 Dashboard do candidato (C01)

```text
┌────────────┬─────────────────────────────────────────────────┐
│ HireBridge │ Início        [🔔 3]  [Ana Souza ▾]             │
│            ├─────────────────────────────────────────────────┤
│ ● Início   │ Olá, Ana 👋                                     │
│   Perfil   │ Seu perfil está 86% completo.                   │
│   Currículos│ [ Completar perfil ]                           │
│   Candidaturas                                               │
│   Recomendadas                                               │
│   Entrevistas                                                │
│   Propostas│ ┌──────────┐ ┌──────────┐ ┌──────────┐         │
│   Privacidade│ │ 12       │ │ 84       │ │ 7        │         │
│            │ │candidaturas│ │score ATS │ │visualizações│      │
│            │ └──────────┘ └──────────┘ └──────────┘         │
│            │                                                 │
│            │ Candidaturas recentes          [Ver todas]      │
│            │ ┌─────────────────────────────────────────────┐ │
│            │ │ Backend .NET · Acme        Em triagem       │ │
│            │ │ Product Designer · Beta    Entrevista 15/12 │ │
│            │ └─────────────────────────────────────────────┘ │
│            │                                                 │
│            │ Vagas recomendadas (92%)       [Ver todas]      │
│            │ ┌─────────────────────────────────────────────┐ │
│            │ │ Senior Backend · Remote · R$ 15–20k         │ │
│            │ └─────────────────────────────────────────────┘ │
└────────────┴─────────────────────────────────────────────────┘
```

### 7.4 Pipeline da vaga (E07)

```text
┌──────────────────────────────────────────────────────────────┐
│ Vagas / Backend .NET                        [Editar] [•••]   │
│ 87 candidaturas · 12 novas · SLA médio 2,1 dias              │
├──────────────────────────────────────────────────────────────┤
│ [Kanban] [Lista]   [Buscar] [Filtros] [Exportar]             │
├──────────┬──────────┬──────────┬──────────┬──────────────────┤
│ Recebida │ Triagem  │ Entrevista│ Proposta │ Contratado       │
│ 24       │ 18       │ 9         │ 3        │ 1                │
│ ┌──────┐ │ ┌──────┐ │ ┌──────┐ │ ┌──────┐ │ ┌──────┐         │
│ │ Ana  │ │ │ João │ │ │ Maria│ │ │ Pedro│ │ │ Lucas│         │
│ │ 92%  │ │ │ 88%  │ │ │ 95%  │ │ │ 90%  │ │ │ 100% │         │
│ │ ⏱ 1d │ │ │ ⏱ 2d │ │ │ ⏱ 3d │ │ │ ⏱ 1d │ │ │      │         │
│ └──────┘ │ └──────┘ │ └──────┘ │ └──────┘ │ └──────┘         │
│ ┌──────┐ │ ┌──────┐ │          │          │                  │
│ │ Diego│ │ │ Carla│ │          │          │                  │
│ │ 74%  │ │ │ 81%  │ │          │          │                  │
│ └──────┘ │ └──────┘ │          │          │                  │
└──────────┴──────────┴──────────┴──────────┴──────────────────┘
```

### 7.5 Editor de currículo (C10/C11)

```text
┌──────────────────────────────────────────────────────────────┐
│ Currículo · Backend 2026        [Preview] [Exportar] [Salvar]│
├───────────────────────────────┬──────────────────────────────┤
│ Seções                        │  Preview                     │
│ ☰ Resumo                      │  ┌────────────────────────┐  │
│ ☰ Experiência                 │  │ ANA SOUZA              │  │
│ ☰ Formação                    │  │ Backend .NET           │  │
│ ☰ Skills                      │  │ ana@example.com        │  │
│ ☰ Idiomas                     │  │                        │  │
│ ☰ Certificações               │  │ RESUMO                 │  │
│                               │  │ ...                    │  │
│ [+ Adicionar seção]           │  │ EXPERIÊNCIA            │  │
│                               │  │ ...                    │  │
│                               │  └────────────────────────┘  │
├───────────────────────────────┴──────────────────────────────┤
│ Score ATS 74 · Bom            [Ver análise completa]         │
│ ⚠ Faltam palavras-chave: Kubernetes, Docker                  │
│ ✓ Formatação excelente                                        │
└──────────────────────────────────────────────────────────────┘
```

### 7.6 Cockpit do SuperAdmin (D01)

```text
┌──────────────────────────────────────────────────────────────┐
│ HireBridge Admin        [Ambiente: PROD]   [Mauricio ▾]      │
├──────────┬───────────────────────────────────────────────────┤
│ Cockpit  │ Visão geral · últimos 30 dias                     │
│ Empresas │ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐  │
│ Usuários │ │ MRR     │ │ Empresas│ │Candidatos│ │ Churn   │  │
│ Vagas    │ │ R$ 50k  │ │ 150     │ │ 20.000  │ │ 2,1%    │  │
│ Moderação│ └─────────┘ └─────────┘ └─────────┘ └─────────┘  │
│ LGPD     │                                                   │
│ Auditoria│ Receita (12 meses)                                │
│ Saúde    │ [ gráfico de linha ]                              │
│          │                                                   │
│          │ Uso de IA          │ Moderação │ LGPD            │
│          │ 48.210 runs        │ 7 abertos │ 2 pendentes     │
│          │ US$ 612            │ 23 resolv.│ 0 atrasados     │
│          │                                                   │
│          │ Top empresas       │ Alertas                    │
│          │ 1. Acme            │ ⚠ p95 1,2s                 │
│          │ 2. Consultoria X   │ ⚠ 3 jobs atrasados         │
└──────────┴───────────────────────────────────────────────────┘
```

### 7.7 Seletor de empresa (A08/E02)

```text
┌──────────────────────────────────────────────┐
│ Selecione a empresa que deseja gerenciar     │
│                                              │
│ ┌──────────────────────────────────────────┐ │
│ │ [Logo] Consultoria Ponte                 │ │
│ │ Owner · 12 vagas ativas                  │ │
│ │ [ Entrar ]                               │ │
│ └──────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────┐ │
│ │ [Logo] Acme Tecnologia                   │ │
│ │ Recruiter · 3 vagas ativas               │ │
│ │ [ Entrar ]                               │ │
│ └──────────────────────────────────────────┘ │
│                                              │
│ + Criar nova empresa                         │
└──────────────────────────────────────────────┘
```

---

## 8. Permissões por tela (resumo)

| Tela | Owner | Admin | Recruiter | Viewer | Candidato | SuperAdmin |
|---|---|---|---|---|---|---|
| Dashboard empresa | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| Vagas (lista) | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| Nova/editar vaga | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ |
| Publicar vaga | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ |
| Pipeline | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| Candidatura (detalhe) | ✅ | ✅ | ✅ | ✅ | ✅ (própria) | ✅ |
| Entrevistas | ✅ | ✅ | ✅ | ✅ | ✅ (próprias) | ✅ |
| Propostas | ✅ | ✅ | ✅ | ✅ | ✅ (próprias) | ✅ |
| Landing editor | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ |
| Equipe | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| Billing | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Analytics | ✅ | ✅ | ✅ | ✅ | ✅ (próprio) | ✅ |
| Admin cockpit | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 9. Checklist de UX/QA por tela

- [ ] Estado vazio com ação.
- [ ] Loading (skeleton).
- [ ] Erro recuperável.
- [ ] Sucesso com próximo passo.
- [ ] Responsivo (390px, 768px, 1440px).
- [ ] Teclado e foco.
- [ ] Labels e erros acessíveis.
- [ ] Contraste.
- [ ] Textos em pt-BR.
- [ ] Sem jargão.
- [ ] Dados sensíveis protegidos.
- [ ] Ação destrutiva com confirmação.
- [ ] URL compartilhável quando aplicável.
- [ ] Analytics do evento.
- [ ] Permissão validada no backend.

---

## 10. Dependências de backend por tela

| Tela | Endpoints principais |
|---|---|
| P04 Landing | `GET /public/companies/{slug}`, `GET /public/companies/{slug}/jobs` |
| P03 Vaga | `GET /public/jobs/{slug}` |
| A02 Cadastro candidato | `POST /auth/register/candidate` |
| A03 Cadastro empresa | `POST /auth/register/company` |
| A08 Selecionar empresa | `POST /auth/switch-context` |
| C01 Dashboard | `GET /candidates/me/dashboard` |
| C10 Editor currículo | `PUT /resumes/{id}` |
| C11 ATS | `POST /resumes/{id}/ats-analysis` |
| C15 Candidatura | `GET /applications/{id}` |
| E01 Dashboard empresa | `GET /companies/{id}/dashboard` |
| E07 Pipeline | `GET /jobs/{id}/applications`, `PATCH /applications/{id}/stage` |
| E12 Perfil candidato | `GET /applications/{id}` |
| E15 Entrevista | `GET /interviews/{id}`, `POST /interviews/{id}/feedback` |
| E17 Proposta | `POST /offers/{id}/send` |
| E19 Landing editor | `PUT /companies/{id}/page` |
| E32 Plano | `GET /companies/{id}/subscription` |
| D01 Cockpit | `GET /admin/cockpit` |
| D14 Moderação | `GET /admin/moderation` |
| D15 LGPD | `GET /admin/lgpd/requests` |

---

## 11. Changelog

### v1.0.0 (2026-12-11)

- Catálogo inicial com 101 telas.
- Identidade visual e design system.
- Fluxos E2E das três personas.
- Wireframes das telas-chave.
- Matriz de permissões por tela.

---

### v1.1.0 (2026-12-29)

- **Telas adicionadas ao catálogo (implementadas além do previsto):**
  - Admin: D17b `/admin/configuracoes` (configurações da plataforma), `/admin/integracoes` (webhooks e integrações globais — D17), `/admin/configuracoes/webhooks` (redireciona para `/admin/integracoes`), D20 `/admin/suporte`.
  - Empresa (subrotas): `/empresa/{companyId}/equipe/permissoes` (E23B), `/empresa/{companyId}/analytics/relatorios` (E28B), `/empresa/{companyId}/configuracoes/integracoes` (E30), `/empresa/{companyId}/configuracoes/api-webhooks` (E31), `/empresa/{companyId}/plano/trocar` (E32B), `/empresa/{companyId}/plano/faturamento` (E32C), `/empresa/{companyId}/propostas/nova` (E17), `/empresa/{companyId}/dominio` (E20), `/empresa/{companyId}/perfil` (E21), `/empresa/{companyId}/locais` (E22), `/empresa/{companyId}/ia` (E29), `/empresa/{companyId}/landing` (E18).
  - Candidato: `/app/perfil/privacidade` (C07, espelhando `/app/privacidade`), `/app/page` (redireciona para `/app/inicio`).
  - Público: `/vagas/[slug]/encerrada` (P12) e página 404 (`not-found`).
  - Extra técnico: `/design-system` (vitrine de componentes).
- **Fluxos atualizados:** E13 (perfil do candidato da empresa) unifica E12/E13 em `/empresa/{companyId}/candidaturas/{applicationId}`.
- **Dependências de backend atualizadas:** ver [API_REFERENCE.md](API_REFERENCE.md) §31.
- **Relatório de conformidade:** [CONFORMIDADE_HIREBRIDGE.md](CONFORMIDADE_HIREBRIDGE.md).

---

## 12. Documentos relacionados

- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
- [documento_HireBridge.md](documento_HireBridge.md)
- [API_REFERENCE.md](API_REFERENCE.md)
- [SECURITY.md](SECURITY.md)
- [GUIA_USO_HIREBRIDGE.md](GUIA_USO_HIREBRIDGE.md)
- [CONFORMIDADE_HIREBRIDGE.md](CONFORMIDADE_HIREBRIDGE.md)
