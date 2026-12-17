# IA, Matching e Currículo ATS — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Público:** produto, engenharia, dados e compliance.

---

## 1. Objetivo

Especificar como o HireBridge usa inteligência artificial, calcula compatibilidade (matching) e avalia currículos para ATS — com foco em **explicabilidade, ética, custo e privacidade**.

---

## 2. Princípios

1. **Humano decide.** IA nunca aprova, reprova ou contrata sozinha.
2. **Explicável.** Todo score tem breakdown e justificativa.
3. **Ético.** Atributos protegidos não entram em scores.
4. **Fundamentado.** IA usa apenas dados reais do perfil/vaga; não inventa.
5. **Transparente.** Conteúdo gerado é marcado como rascunho.
6. **Econômico.** Cache, modelos menores e quotas.
7. **Resiliente.** Fallback entre provedores e modo degradado.
8. **Privado.** Minimização de PII e provedores sem treinamento.
9. **Avaliado.** Métricas de qualidade, viés e alucinação.
10. **Auditável.** Todo uso registra feature, custo, latência e resultado.

---

## 3. Arquitetura de IA

```mermaid
flowchart TB
    subgraph Request
        U[Usuário] --> API[API]
        API --> AUTH[AuthZ + plano]
        AUTH --> QUOTA[Créditos]
        QUOTA --> REDACT[Redação de PII]
        REDACT --> PROMPT[Prompt builder]
    end

    subgraph Intelligence
        PROMPT --> CACHE{Cache?}
        CACHE -- hit --> OUT[Resposta]
        CACHE -- miss --> ROUTER[Provider router]
        ROUTER --> OAI[OpenAI]
        ROUTER --> GROQ[Groq]
        ROUTER --> OLL[Ollama]
        OAI --> VALID[Validação de schema]
        GROQ --> VALID
        OLL --> VALID
        VALID --> MOD[Moderação]
        MOD --> OUT
    end

    subgraph Persistence
        OUT --> ART[ai_artifacts]
        OUT --> RUN[ai_runs]
        OUT --> LEDGER[credit_ledger]
    end
```

### 3.1 Componentes

| Componente | Responsabilidade |
|---|---|
| `AiController` | Endpoints, validação de entrada |
| `AiOrchestrator` | Pipeline, quotas, cache |
| `PromptBuilder` | Templates versionados |
| `PiiRedactor` | Remove/mascara PII |
| `ProviderRouter` | Seleção, fallback, timeout |
| `OutputValidator` | JSON schema, tamanho, moderação |
| `AiUsageService` | Tokens, custo, créditos |
| `AiArtifactRepository` | Rascunhos e feedback |

### 3.2 Contrato de provedor

```csharp
public sealed record LlmRequest(
    string SystemPrompt,
    string UserPrompt,
    string? JsonSchema,
    int MaxTokens,
    double Temperature,
    string Feature);

public sealed record LlmResponse(
    string Content,
    int InputTokens,
    int OutputTokens,
    string Model,
    TimeSpan Latency);

public interface ILlmProvider
{
    string Name { get; }
    Task<LlmResponse> CompleteAsync(LlmRequest request, CancellationToken ct);
    Task<float[]> EmbedAsync(string text, CancellationToken ct);
}
```

### 3.3 Roteamento

| Feature | Modelo primário | Fallback | Temperatura |
|---|---|---|---|
| Job description | GPT-4.1 mini | Groq Llama | 0.7 |
| Screening questions | GPT-4.1 mini | Groq | 0.6 |
| Resume analysis | GPT-4.1 mini | Groq | 0.2 |
| Match explanation | GPT-4.1 mini | Groq | 0.3 |
| Candidate summary | GPT-4.1 mini | Groq | 0.2 |
| Interview kit | GPT-4.1 mini | Groq | 0.6 |
| Career chat | GPT-4.1 mini | Groq | 0.7 |
| Embeddings | text-embedding-3-small | — | — |

> Nomes de modelos são configuração, não código. A tabela é referência inicial e deve ser revisada trimestralmente.

---

## 4. Casos de uso de IA

### 4.1 Gerar descrição de vaga

**Entrada:** título, área, senioridade, modelo, skills, tom.
**Saída:** resumo, responsabilidades, requisitos, diferenciais, benefícios.
**Regras:**

- Linguagem inclusiva.
- Sem exigências ilegais ou discriminatórias.
- Sem promessas de salário.
- Máx. 600 palavras.
- Revisão obrigatória antes de publicar.

**Prompt (resumo):**

```text
Você é especialista em recrutamento inclusivo no Brasil.
Gere uma descrição de vaga em pt-BR, clara e objetiva.
Use apenas os dados fornecidos. Não invente benefícios, salário ou requisitos.
Evite linguagem que exclua grupos protegidos.
Retorne JSON com: summary, responsibilities[], requirements[], niceToHave[], benefits[].
```

### 4.2 Gerar perguntas de triagem

**Entrada:** vaga + skills.
**Saída:** 3–8 perguntas, com tipo e se é eliminatória.
**Regras:**

- Perguntas objetivas e relacionadas à vaga.
- Não perguntar idade, estado civil, filhos, religião, saúde ou deficiência.
- Eliminatórias apenas para requisitos legais/essenciais.
- Revisão obrigatória.

### 4.3 Analisar currículo (ATS)

**Entrada:** currículo estruturado + vaga-alvo.
**Saída:** score, dimensões, problemas, sugestões, keywords.
**Regras:**

- Não inventar experiência.
- Sugerir apenas o que o candidato pode comprovar.
- Explicar o “porquê” de cada item.
- Linguagem encorajadora, não punitiva.

### 4.4 Tailoring de currículo

**Entrada:** currículo + vaga.
**Saída:** versão reorganizada + diff + lacunas.
**Regras:**

- Reordenar seções e destacar experiências relevantes.
- Ajustar palavras-chave **presentes** no perfil.
- Nunca criar cargo, empresa, data, formação ou certificação.
- Candidato aprova cada mudança.

### 4.5 Explicar match

**Entrada:** breakdown do score + dados da vaga/candidato.
**Saída:** parágrafo com pontos fortes, lacunas e recomendação de conversa.
**Regras:**

- Não usar atributos protegidos.
- Não afirmar que o candidato “é” algo; falar de evidências.
- Não recomendar contratação; apenas apoiar a decisão.

### 4.6 Resumo de candidato

**Entrada:** perfil + candidatura + vaga.
**Saída:** resumo de 5–8 linhas para o recrutador.
**Regras:**

- Factual e referenciado.
- Sem adjetivos discriminatórios.
- Destacar aderência e lacunas.

### 4.7 Kit de entrevista

**Entrada:** vaga + perfil.
**Saída:** perguntas comportamentais (STAR), técnicas e critérios de avaliação.
**Regras:**

- Perguntas abertas e job-related.
- Sem perguntas invasivas.
- Incluir sinais de resposta forte/fraca.

### 4.8 Chat de carreira

**Entrada:** mensagem + contexto do perfil.
**Saída:** orientação prática.
**Regras:**

- Não prometer emprego.
- Não dar aconselhamento jurídico/médico.
- Encaminhar para ajuda humana quando necessário.
- Limite de mensagens por plano.

### 4.9 Análise de viés

**Entrada:** texto da vaga.
**Saída:** alertas de linguagem excludente + sugestões.
**Regras:**

- Apontar termos como “jovem”, “dinâmico”, “ele/ela”, “cultura fit”.
- Sugerir alternativa inclusiva.
- Não bloquear publicação automaticamente; exigir revisão.

---

## 5. Matching

### 5.1 Fórmula

```text
score = 0.35 * skills
      + 0.20 * experience
      + 0.15 * education
      + 0.15 * location
      + 0.10 * salary
      + 0.05 * languages
      + bonus
```

- `score` final limitado a 100.
- `bonus` entre 0 e 10.
- Cada dimensão retorna 0–100 + evidências.

### 5.2 Hard filters

Avaliados antes do score:

| Filtro | Condição | Resultado |
|---|---|---|
| Skill obrigatória | Candidato não possui | `hardFiltersPassed = false` |
| Autorização de trabalho | Vaga exige e candidato não tem | `false` |
| Localização obrigatória | Presencial/híbrido fora do raio e sem relocação | `false` |
| Requisito legal | Ex.: registro profissional | `false` |
| Vaga PcD | Candidato não se declara PcD | `false` (se vaga exclusiva) |

Candidatos com hard filter reprovado podem aparecer separados (“fora do perfil”), nunca ocultos sem explicação.

### 5.3 Skills (35%)

```text
skillScore = Σ(peso_skill * match_skill) / Σ(peso_skill) * 100
```

`match_skill`:

| Situação | Valor |
|---|---|
| Skill presente, nível ≥ exigido, anos ≥ mínimo | 1.0 |
| Skill presente, nível ≥ exigido, anos < mínimo | 0.8 |
| Skill presente, nível abaixo | 0.5 |
| Skill ausente, mas sinônimo/relacionada | 0.3 |
| Skill ausente | 0 |

- Skills obrigatórias valem 3x; desejáveis 1x.
- Sinônimos vêm de `job.skills.aliases`.
- Embeddings capturam equivalência semântica (ex.: “.NET” e “C#”).

### 5.4 Experiência (20%)

```text
experienceScore = 0.5 * yearsScore + 0.3 * relevanceScore + 0.2 * seniorityScore
```

| Componente | Cálculo |
|---|---|
| `yearsScore` | `min(1, anos_relevantes / anos_exigidos) * 100` (se não exigido, 100) |
| `relevanceScore` | Similaridade entre títulos/descrições (embedding + keywords) |
| `seniorityScore` | 100 se igual; 80 se um nível acima; 50 se um abaixo; 20 se dois+ |

Bônus: conquistas quantificadas (+5), progressão de carreira (+5), recência (+5), mas o total da dimensão é limitado a 100.

### 5.5 Formação (15%)

| Situação | Score |
|---|---|
| Formação acima ou igual à exigida | 100 |
| Um nível abaixo | 60 |
| Dois níveis abaixo | 20 |
| Vaga não exige | 100 |
| Formação em área correlata | 80 |
| Formação em área não correlata | 40 |

### 5.6 Localização e modelo (15%)

| Situação | Score |
|---|---|
| Remoto e candidato aceita remoto | 100 |
| Mesma cidade | 100 |
| Mesma região metropolitana | 85 |
| Mesmo estado, disposto a mudar | 70 |
| Outro estado, disposto a mudar | 50 |
| Presencial/híbrido incompatível e sem mudança | 0 |
| Híbrido com distância > 50 km e sem mudança | 20 |

- Distância calculada por Haversine.
- Vaga “remoto Brasil” aceita qualquer UF.
- Vaga “remoto LATAM” aceita países elegíveis.

### 5.7 Salário (10%)

| Situação | Score |
|---|---|
| Pretenção ≤ máximo da vaga | 100 |
| Pretenção até 10% acima do máximo | 70 |
| Pretenção até 20% acima | 40 |
| Acima de 20% | 0 |
| Candidato sem pretenção | 60 |
| Vaga sem salário | 70 |

### 5.8 Idiomas (5%)

| Situação | Score |
|---|---|
| Idioma exigido com proficiência ≥ | 100 |
| Um nível abaixo | 50 |
| Não possui | 0 |
| Vaga não exige | 100 |

### 5.9 Bônus (0–10)

| Item | Pontos |
|---|---|
| Disponibilidade imediata | +3 |
| Indicação de funcionário | +2 |
| Perfil verificado | +3 |
| Já segue a empresa | +2 |
| Candidatura com carta personalizada | +1 |
| **Cap** | **10** |

### 5.10 Penalidades

| Item | Pontos |
|---|---|
| Lacuna em skill obrigatória | −15 (além do hard filter) |
| Salário > 30% acima | −10 |
| Localização incompatível | −20 |
| Currículo desatualizado > 2 anos | −5 |

O score nunca fica abaixo de 0.

### 5.11 Exemplo

**Vaga:** Backend .NET Pleno, híbrido São Paulo, CLT, R$ 8–12k, skills C# (obrigatória), .NET (obrigatória), SQL (obrigatória), Azure (desejável), inglês intermediário.

**Candidata Ana:**

- Skills: 4/4 (C#, .NET, SQL, Azure) → 100 × 0.35 = 35
- Experiência: 4 anos vs. 3 exigidos, título correlato, pleno → 92 × 0.20 = 18,4
- Formação: superior completo → 100 × 0.15 = 15
- Localização: mesma cidade, aceita híbrido → 100 × 0.15 = 15
- Salário: pretensão 11k, máximo 12k → 100 × 0.10 = 10
- Idiomas: inglês avançado vs. intermediário → 100 × 0.05 = 5
- Bônus: disponibilidade imediata +3, perfil verificado +3 → +6
- **Total: 35 + 18,4 + 15 + 15 + 10 + 5 + 6 = 104,4 → 100**

Exibição: **100** com destaque “atende todos os requisitos”.

### 5.12 Explicabilidade

```json
{
  "score": 88,
  "summary": "Forte aderência técnica e de localização; salário ligeiramente acima da faixa.",
  "dimensions": [
    {
      "name": "skills",
      "score": 92,
      "weight": 35,
      "status": "atende",
      "evidence": ["C# (avançado, 5 anos)", ".NET (avançado, 5 anos)", "SQL (avançado, 4 anos)"],
      "gaps": ["Kubernetes"]
    }
  ],
  "hardFilters": { "passed": true, "details": [] },
  "recommendation": "Conversar sobre faixa salarial e aprofundar Kubernetes."
}
```

### 5.13 Recalculação

- Ao publicar/editar vaga.
- Ao atualizar perfil/currículo.
- Ao aplicar.
- Job noturno para vagas ativas.
- Snapshot salvo na candidatura.

### 5.14 Feedback e calibração

- Botão “match útil?” (sim/não/motivo).
- Métricas: precision@10, recall@50, NDCG.
- Revisão trimestral dos pesos com dados de contratação.
- Nunca usar atributos protegidos como feature.

---

## 6. Currículo ATS

### 6.1 O que é um ATS

Sistema que lê, interpreta e indexa currículos. Parsers falham com:

- Tabelas e colunas.
- Caixas de texto e imagens.
- Cabeçalhos/rodapés.
- Fontes exóticas.
- Ícones no lugar de texto.
- PDF escaneado (imagem).
- Títulos não convencionais.

### 6.2 Regras de geração

| Regra | Implementação |
|---|---|
| Uma coluna | Layout linear |
| Sem foto | Removida |
| Sem tabelas | Listas e headings |
| Fonte legível | Inter/Arial/Calibri 10–12 pt |
| Contato no topo | Nome, cargo, e-mail, telefone, cidade, links |
| Títulos padrão | “Resumo”, “Experiência”, “Formação”, “Skills”, “Idiomas”, “Certificações” |
| Datas | `MM/AAAA` |
| Bullets | `•` com 1–2 linhas |
| Comprimento | 1–2 páginas |
| PDF | Texto selecionável, sem proteção |
| DOCX | Estilos padrão, sem macros |

### 6.3 Score ATS

| Dimensão | Peso | Critérios |
|---|---|---|
| **Parseabilidade** | 25 | Texto extraível, headings reconhecíveis, contato, sem tabelas/imagens, seções |
| **Palavras-chave** | 25 | Skills, título, ferramentas, certificações, soft skills; match exato + sinônimos |
| **Experiência** | 20 | Datas, cargos, empresas, conquistas quantificadas, verbos de ação, relevância |
| **Formatação** | 15 | Fonte, margens, comprimento, consistência, bullets, sem elementos gráficos |
| **Completude** | 15 | Contato, resumo, skills, formação, idiomas, links |

#### Parseabilidade (25)

| Item | Pontos |
|---|---|
| Texto extraível | 8 |
| Headings padrão | 5 |
| Contato completo | 4 |
| Sem tabelas/imagens | 4 |
| Ordem lógica | 2 |
| Sem cabeçalho/rodapé complexo | 2 |

#### Palavras-chave (25)

```text
keywordScore = min(25, 25 * (matched_weight / total_weight))
```

- Skills obrigatórias valem 3; desejáveis 1.
- Título-alvo vale 2.
- Sinônimos contam.
- Excesso de keywords (stuffing) penaliza −5.

#### Experiência (20)

| Item | Pontos |
|---|---|
| Todas as experiências com datas | 5 |
| Cargos e empresas claros | 4 |
| Conquistas quantificadas | 5 |
| Verbos de ação | 3 |
| Relevância para a vaga | 3 |

#### Formatação (15)

| Item | Pontos |
|---|---|
| Fonte legível | 4 |
| Margens adequadas | 3 |
| Comprimento 1–2 páginas | 3 |
| Consistência de datas/bullets | 3 |
| Sem elementos gráficos | 2 |

#### Completude (15)

| Item | Pontos |
|---|---|
| Contato | 4 |
| Resumo | 3 |
| Skills | 3 |
| Formação | 3 |
| Idiomas/links | 2 |

### 6.4 Faixas

| Score | Faixa | Mensagem |
|---|---|---|
| 0–49 | Crítico | “Seu currículo pode não ser lido. Vamos corrigir o essencial.” |
| 50–69 | Atenção | “Legível, mas faltam palavras-chave e detalhes.” |
| 70–84 | Bom | “Boa base. Pequenos ajustes aumentam a aderência.” |
| 85–100 | Excelente | “Pronto para a maioria dos ATS.” |

### 6.5 Relatório

```json
{
  "score": 74,
  "band": "bom",
  "dimensions": {
    "parseability": 92,
    "keywords": 58,
    "experience": 76,
    "formatting": 88,
    "completeness": 80
  },
  "issues": [
    {
      "code": "MISSING_KEYWORD",
      "severity": "high",
      "field": "skills",
      "message": "A vaga pede Kubernetes e você não menciona.",
      "suggestion": "Se você tem experiência, adicione em Skills ou em uma conquista."
    },
    {
      "code": "NO_METRICS",
      "severity": "medium",
      "message": "Suas conquistas não têm números.",
      "suggestion": "Ex.: 'reduzi latência em 30%' em vez de 'melhorei performance'."
    }
  ],
  "matchedKeywords": ["C#", ".NET", "SQL", "Azure"],
  "missingKeywords": ["Kubernetes", "Docker"],
  "readability": { "pages": 2, "words": 480, "columns": 1, "font": "Inter" }
}
```

### 6.6 Tailoring ético

| Permitido | Proibido |
|---|---|
| Reordenar seções | Criar experiência |
| Destacar skills existentes | Inventar certificação |
| Reescrever bullets com verbos de ação | Alterar datas |
| Adicionar keywords presentes no perfil | Adicionar empresa |
| Remover conteúdo irrelevante | Criar formação |
| Sugerir métricas | Inventar números |

Fluxo:

```text
Currículo base → análise da vaga → diff revisável → candidato aprova → nova versão
```

O candidato vê lado a lado “antes/depois” e pode aceitar item por item.

### 6.7 Templates

| Template | Público | Seções |
|---|---|---|
| Clássico | Geral | Resumo, Experiência, Formação, Skills, Idiomas |
| Compacto | Júnior/1 página | Resumo, Formação, Experiência, Skills |
| Tecnologia | Tech | Resumo, Stack, Experiência, Projetos, Formação |
| Executivo | Liderança | Resumo, Resultados, Experiência, Formação, Certificações |
| Primeiro Emprego | Estágio/aprendiz | Objetivo, Formação, Projetos, Skills, Idiomas |

### 6.8 Exportação

- PDF via QuestPDF, com fonte embutida e texto selecionável.
- DOCX via OpenXML, estilos padrão.
- Nome: `curriculo-{slug-nome}-{slug-cargo}.pdf`.
- Metadados limpos (autor = nome, sem software).
- Tamanho < 2 MB.
- Sem links quebrados.

---

## 7. Busca híbrida

```text
hybrid_score = 0.6 * text_score + 0.4 * vector_score
```

- `text_score`: `ts_rank` normalizado.
- `vector_score`: `1 - (embedding <=> query_embedding)`.
- Filtros aplicados antes do ranking.
- Boost por recência, salário visível e empresa verificada.
- Deduplicação por `job_id`.
- Cache de 5 min para queries populares.

### 7.1 Embeddings

- Modelo: `text-embedding-3-small` (1536d).
- Conteúdo: título + área + skills + resumo da descrição.
- Atualização: ao publicar/editar vaga e ao atualizar perfil.
- Custo: batch e cache por hash.
- Normalização: cosseno.

---

## 8. Guardrails

### 8.1 PII

- Mascarar e-mail, telefone, CPF, endereço completo antes de enviar.
- Nome pode ser mantido para personalização; se não necessário, remover.
- Dados sensíveis (PcD, saúde, gênero, raça) **nunca** enviados.
- Currículo enviado como texto estruturado, não como arquivo bruto.

### 8.2 Atributos protegidos

Lista de exclusão:

- Idade/data de nascimento.
- Gênero, identidade de gênero, orientação sexual.
- Raça/cor, etnia.
- Religião.
- Deficiência/saúde.
- Estado civil, filhos.
- Nacionalidade (exceto autorização de trabalho).
- Foto.
- Endereço exato (usar cidade/UF).
- Nome (quando não necessário).

### 8.3 Moderação

- Bloqueio de conteúdo ilegal, violento, sexual ou discriminatório.
- Bloqueio de instruções para fraude.
- Resposta padrão quando bloqueado.
- Registro do bloqueio.

### 8.4 Validação de saída

- JSON schema quando aplicável.
- Tamanho máximo.
- Campos obrigatórios.
- Sem HTML/script.
- Sem URLs não permitidas.
- Sem dados inventados (checagem factual para currículo).

### 8.5 Limites

| Item | Limite |
|---|---|
| Tokens de entrada | 8.000 |
| Tokens de saída | 2.000 |
| Timeout | 30 s |
| Retries | 2 |
| Requisições/min | 20 por usuário |
| Créditos | conforme plano |

---

## 9. Privacidade e fornecedores

- Contrato com provedores (DPA) e cláusulas de não treinamento.
- Dados podem ser processados fora do Brasil; informado na política.
- Retenção de artefatos: 90 dias (rascunhos), salvo se salvos pelo usuário.
- Logs de IA: metadados, sem prompt completo com PII.
- Direito de exclusão se aplica a artefatos.
- Avaliação de fornecedor anual.
- Fallback local (Ollama) para dados sensíveis, quando possível.

---

## 10. Avaliação de qualidade

### 10.1 Golden set

- 100 casos rotulados por especialistas.
- Cobertura: descrição, perguntas, ATS, match, entrevista, chat.
- Revisão trimestral.

### 10.2 Métricas

| Métrica | Meta |
|---|---|
| Helpfulness (1–5) | ≥ 4,0 |
| Hallucination rate | < 2% |
| JSON válido | ≥ 99% |
| Latência p95 | < 8 s |
| Custo médio/geração | < US$ 0,01 |
| Feedback negativo | < 10% |
| Viés detectado | 0 casos críticos |

### 10.3 Testes

- Prompt regression.
- A/B de modelos.
- Avaliação cega por humanos.
- Red teaming trimestral.
- Teste de prompt injection.

---

## 11. Custos e quotas

### 11.1 Controle

- Créditos por plano.
- Cache de respostas idênticas.
- Modelos menores para tarefas simples.
- Batch de embeddings.
- Limite de tokens.
- Alerta em 80% do orçamento.

### 11.2 Estimativa

| Feature | Tokens médios | Custo alvo |
|---|---|---|
| Job description | 1.500 | < US$ 0,01 |
| Screening questions | 800 | < US$ 0,005 |
| Resume analysis | 3.000 | < US$ 0,02 |
| Match explanation | 1.200 | < US$ 0,01 |
| Interview kit | 2.000 | < US$ 0,015 |
| Career chat | 1.000 | < US$ 0,008 |

> Valores de referência; revisar conforme tabela vigente do provedor.

### 11.3 Quotas

| Plano | Créditos/mês |
|---|---|
| Company Free | 50 |
| Growth | 500 |
| Scale | 3.000 |
| Enterprise | Negociado |
| Candidate Free | 20 |
| Candidate Pro | 200 |

---

## 12. Fallback e modo degradado

| Falha | Comportamento |
|---|---|
| OpenAI 5xx/429 | Retry → Groq → Ollama |
| Todos indisponíveis | `503 AI_PROVIDER_UNAVAILABLE` com mensagem |
| Timeout | Retry 1x; depois fallback |
| JSON inválido | Reprompt 1x; depois erro |
| Moderação bloqueia | `422 AI_BLOCKED` |
| Quota esgotada | `402 AI_QUOTA_EXCEEDED` com upgrade |

O fluxo principal (vaga, candidatura, currículo manual) continua funcionando sem IA.

---

## 13. Roadmap de IA

| Fase | Entrega |
|---|---|
| MVP | Descrição, perguntas, ATS, match explanation, resumo |
| Fase 2 | Tailoring, carta, kit de entrevista, chat de carreira, viés |
| Fase 3 | Tradução, sourcing, agente de triagem assistida |
| Fase 4 | Modelos próprios/fine-tuning com dados autorizados |

---

## 14. Documentos relacionados

- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
- [documento_HireBridge.md](documento_HireBridge.md)
- [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md)
- [SECURITY.md](SECURITY.md)
- [MODELAGEM_BANCO.md](MODELAGEM_BANCO.md)
- [TEST_PLAN.md](TEST_PLAN.md)
