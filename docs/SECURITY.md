# Segurança e LGPD — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Classificação:** Interno · **Owner:** Sunkanmi Solutions

---

## 1. Objetivo

Definir o modelo de segurança do HireBridge: ameaças, autenticação, autorização, isolamento multi-tenant, criptografia, proteções de aplicação, segurança de IA, LGPD, auditoria, segurança de infraestrutura, SDLC seguro e resposta a incidentes.

---

## 2. Modelo de ameaças (resumo)

### 2.1 Ativos

| Ativo | Sensibilidade |
|---|---|
| Credenciais e sessões | Crítica |
| Dados pessoais de candidatos | Alto |
| Currículos e históricos profissionais | Alto |
| Dados de saúde (PcD) e diversidade | Sensível |
| Vagas e dados de empresas | Médio |
| Candidaturas e feedbacks | Alto |
| Financeiro (faturas, assinaturas) | Alto |
| Auditoria | Alto |
| Chaves de API e segredos | Crítico |
| Modelos e prompts de IA | Médio |

### 2.2 Atores de ameaça

- Candidato mal-intencionado tentando acessar dados de outros candidatos.
- Empresa tentando acessar dados de outra empresa.
- Ex-funcionário com credenciais antigas.
- Atacante externo (credential stuffing, scraping, injeção).
- Insider (funcionário ou prestador).
- Fornecedor comprometido (IA, storage, e-mail).
- Bot de fraude/spam de vagas.

### 2.3 STRIDE

| Ameaça | Exemplo | Controle |
|---|---|---|
| **Spoofing** | Login com credencial vazada | MFA, Argon2id, rate limit, detecção de anomalia |
| **Tampering** | Alterar `company_id` no request | Validação de token + RLS |
| **Repudiation** | Negar ação destrutiva | Auditoria imutável com ator e IP |
| **Information disclosure** | IDOR em candidatura | AuthZ por recurso + testes |
| **Denial of service** | Flood de busca/IA | Rate limit, fila, quota |
| **Elevation of privilege** | Viewer tentando publicar | RBAC + verificação no handler |
| **SSRF** | URL de webhook apontando para metadata | Allowlist + bloqueio de IP privado |
| **XSS** | Currículo com script | Sanitização + CSP |
| **CSRF** | Ação via site malicioso | SameSite + double-submit |
| **Upload malicioso** | PDF com exploit | MIME real, antivírus, bucket privado |

### 2.4 Superfícies de ataque

- Formulários públicos (cadastro, candidatura, talent pool).
- Uploads (currículo, logo, capa).
- URLs de webhook.
- Integrações de IA (prompt injection).
- Landing pages (conteúdo do usuário).
- API pública (busca).
- Painel admin.
- E-mails transacionais (phishing/spoofing).

---

## 3. Autenticação

### 3.1 Senhas

- Argon2id: `memory=64MB`, `iterations=3`, `parallelism=1`.
- Mínimo 10 caracteres; máximo 128.
- Bloqueio de senhas comuns (lista top 10k) e de dados do usuário.
- Sem expiração periódica; troca em incidente.
- Reset com token de uso único (30 min), hash no banco, invalidação após uso.
- Nunca logar senha, hash ou token.

### 3.2 Sessões

- Access JWT 15 min (RS256).
- Refresh opaco 256 bits, hash SHA-256 no banco, rotação a cada uso.
- Detecção de reuso de refresh → revoga família de sessões.
- Cookie `httpOnly`, `Secure`, `SameSite=Lax`, `Path=/`.
- Logout revoga sessão; logout-all revoga todas.
- Limite de 10 sessões ativas; a mais antiga é revogada.

### 3.3 MFA

- TOTP (RFC 6238), 30s, 6 dígitos.
- Segredo cifrado com AES-256-GCM e chave em KMS/env.
- 10 recovery codes de uso único, hash.
- Obrigatório para SuperAdmin.
- Opcional para empresa e candidato.
- Reset de MFA apenas via suporte com verificação de identidade.

### 3.4 Proteções de login

- Rate limit 5/15 min por e-mail+IP.
- Bloqueio progressivo: 5 falhas → 1 min; 10 → 15 min; 20 → 1h.
- CAPTCHA após 3 falhas.
- Notificação de login de novo dispositivo.
- Detecção de credential stuffing (lista de senhas vazadas).
- Mensagens genéricas (“e-mail ou senha inválidos”) para não enumerar contas.

### 3.5 Verificação de e-mail

- Obrigatória para publicar vaga e candidatar-se.
- Token 24h, uso único.
- Reenvio limitado a 3/h.

### 3.6 OAuth (fase 2)

- Google/LinkedIn com PKCE.
- Estado anti-CSRF.
- Vínculo por e-mail verificado.
- Sem acesso a contatos sem consentimento.

---

## 4. Autorização

### 4.1 Modelo

**RBAC + ABAC (resource ownership) + RLS.**

```text
Usuário → papel global (superadmin/candidate)
        → membership na empresa (owner/admin/recruiter/viewer)
        → recurso pertence à empresa?
        → ação permitida para o papel?
```

### 4.2 Matriz de permissões

| Recurso / Ação | SuperAdmin | Owner | Admin | Recruiter | Viewer | Candidato |
|---|---|---|---|---|---|---|
| Empresa: ver | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Empresa: editar | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Empresa: excluir | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Equipe: ver | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Equipe: convidar/remover | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Billing: ver/gerir | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Vaga: ver | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (pública) |
| Vaga: criar/editar | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Vaga: publicar/pausar | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Vaga: excluir/arquivar | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Candidatura: ver | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (própria) |
| Candidatura: mover etapa | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Candidatura: reprovar | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Candidatura: desistir | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (própria) |
| Entrevista: agendar | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Entrevista: feedback | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Proposta: criar/enviar | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Proposta: aceitar/recusar | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (própria) |
| Talent pool: ver | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Talent pool: adicionar | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Landing page: editar | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Landing page: publicar | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Analytics: ver | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (próprios) |
| IA: usar | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ (própria) |
| Admin: cockpit | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin: moderar | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin: auditoria | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin: impersonation | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

### 4.3 Regras de recurso

1. `company_id` do recurso deve ser igual ao do token (exceto SuperAdmin).
2. Candidato só acessa `candidate_id == sub`.
3. Empresa só vê candidato via candidatura ou talent pool consentido.
4. Notas internas nunca são expostas ao candidato.
5. Feedback de entrevista é visível apenas à empresa.
6. Proposta é visível à empresa e ao candidato.
7. Landing page pública só lê dados publicados.
8. SuperAdmin não escreve em nome de empresa sem auditoria.

### 4.4 IDOR — testes obrigatórios

Para cada recurso, testar:

- Acesso com ID de outra empresa → `403/404`.
- Acesso com ID de outro candidato → `403/404`.
- Alteração de `company_id` no corpo → ignorada/rejeitada.
- Token de empresa A em rota da empresa B → `403`.
- Viewer tentando escrita → `403`.
- Ex-membro após remoção → `403`.

### 4.5 SuperAdmin

- MFA obrigatório.
- Sessão de 8h (não 7 dias).
- Toda ação cross-tenant auditada.
- Impersonation somente leitura, 30 min, com justificativa.
- Ações destrutivas exigem dupla confirmação e motivo.
- Sem acesso a senhas ou segredos.

---

## 5. Isolamento multi-tenant

### 5.1 Defesa em profundidade

```text
1. Token com company_id
2. Middleware valida membership
3. Handler valida papel e recurso
4. EF Core query filter
5. PostgreSQL RLS
6. Views security_barrier
7. Testes automatizados
8. Auditoria de acesso
```

### 5.2 Regras

- Nenhum endpoint aceita `company_id` sem validar contra o token.
- `company_id` de corpo é usado apenas para criar (e validado contra membership).
- Joins cross-tenant são proibidos.
- Cache keys incluem `company_id`.
- Jobs assíncronos carregam `company_id` no payload.
- Logs incluem `company_id` para rastreio.
- Métricas nunca cruzam empresas.

### 5.3 Riscos específicos

| Risco | Mitigação |
|---|---|
| Query sem filtro | Query filter global + code review |
| Raw SQL sem tenant | Revisão obrigatória + testes |
| Cache compartilhado | Prefixo por tenant |
| Job sem contexto | Payload explícito + validação |
| Export CSV vazando | Filtro no backend + auditoria |
| IA com contexto cruzado | Contexto isolado por request |

---

## 6. Criptografia

| Uso | Algoritmo |
|---|---|
| Senha | Argon2id |
| Token de sessão | 256 bits aleatórios + SHA-256 |
| JWT | RS256 (chave 2048+) |
| Dados sensíveis em repouso | AES-256-GCM |
| TLS | 1.2+ (preferir 1.3) |
| Backup | AES-256 |
| Assinatura de webhook | HMAC-SHA256 |
| Hash de arquivo | SHA-256 |

- Chaves em KMS/variável de ambiente, nunca no código.
- Rotação anual e em incidente.
- Segredos de MFA e webhooks cifrados por coluna.
- Dados de saúde e diversidade com acesso restrito e mascaramento em logs.

### 6.1 Classificação de dados

| Classe | Exemplos | Controle |
|---|---|---|
| **Pública** | Vagas publicadas, landing page | Livre |
| **Interna** | Métricas agregadas, configurações | Autenticado |
| **Confidencial** | Currículo, candidatura, e-mail, telefone | AuthZ + criptografia |
| **Sensível** | PcD, saúde, gênero, raça, dados de menores | Restrito + base legal + auditoria |
| **Secreta** | Senhas, chaves, tokens | Nunca exposta |

---

## 7. Proteções de aplicação

### 7.1 OWASP Top 10

| Risco | Controle |
|---|---|
| Broken Access Control | RBAC + RLS + testes IDOR |
| Cryptographic Failures | TLS, AES, Argon2id, sem dados em URL |
| Injection | ORM parametrizado, validação, sem `eval` |
| Insecure Design | Threat modeling, abuso, limites |
| Security Misconfiguration | CSP, HSTS, headers, least privilege |
| Vulnerable Components | Dependabot, SCA, atualização |
| Auth Failures | MFA, rate limit, sessão segura |
| Data Integrity Failures | Assinatura de webhook, checksum |
| Logging Failures | Logs estruturados, alertas, auditoria |
| SSRF | Allowlist, bloqueio de IP privado |

### 7.2 Headers

```http
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Content-Security-Policy: default-src 'self'; img-src 'self' data: https:; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(self)
Cross-Origin-Opener-Policy: same-origin
```

### 7.3 CSRF

- Cookies `SameSite=Lax`.
- Double-submit token em mutações.
- Validação de `Origin`/`Referer`.
- Endpoints de API com Bearer não usam cookie.

### 7.4 XSS

- React escapa por padrão; evitar `dangerouslySetInnerHTML`.
- Sanitização de HTML de descrição de vaga (DOMPurify no servidor).
- CSP restritiva.
- Sem scripts de terceiros nas páginas públicas.

### 7.5 Uploads

- Validação de extensão + MIME real (magic bytes).
- Tamanho máximo.
- Bucket privado.
- Antivírus (ClamAV).
- Nome sanitizado e chave UUID.
- Sem execução.
- URL assinada curta.
- Remoção de metadados EXIF de imagens.

### 7.6 SSRF

- Webhooks: HTTPS, allowlist de domínios, bloqueio de `localhost`, IP privado, metadata cloud.
- Resolução DNS validada no momento da chamada.
- Timeout e limite de resposta.
- Sem redirecionamentos para destinos internos.

### 7.7 Rate limiting e abuso

- Limites por IP, usuário e empresa.
- Detecção de scraping (muitas buscas).
- CAPTCHA em cadastro/login suspeito.
- Bloqueio temporário e revisão manual.
- Limite de candidaturas por minuto.

### 7.8 E-mails

- SPF, DKIM e DMARC.
- Links assinados e com expiração.
- Sem dados sensíveis no corpo.
- Aviso de segurança em e-mails críticos.
- Prevenção de open redirect.

---

## 8. Segurança de IA

| Risco | Controle |
|---|---|
| Prompt injection | Separação de instruções e dados; validação de saída; sem ferramentas perigosas |
| Vazamento de PII | Minimização, mascaramento, DPA, no-training |
| Conteúdo enviesado | Exclusão de atributos protegidos, avaliação, revisão humana |
| Alucinação | Grounding nos dados do perfil/vaga; validação; aviso |
| Custo descontrolado | Quotas, créditos, cache, limites de token |
| Uso indevido | Termos, moderação, bloqueio de conteúdo ilegal |
| Dependência de provedor | Fallback e abstração |

### 8.1 Regras

1. Nenhuma decisão automatizada de contratação/reprovação.
2. Atributos protegidos não entram em prompts de matching.
3. Saída é rascunho; humano revisa.
4. Logs não armazenam prompt completo com PII.
5. Provedores com contrato de não treinamento.
6. Avaliação de qualidade e viés trimestral.
7. Botão de denúncia de resposta inadequada.

### 8.2 Prompt injection

- Dados do usuário são delimitados e rotulados.
- Instruções do sistema têm precedência.
- Saída estruturada validada por schema.
- Sem execução de código ou chamadas externas a partir da saída.
- Conteúdo do currículo nunca é interpretado como instrução.

---

## 9. LGPD

### 9.1 Papéis

| Papel | Quem | Responsabilidade |
|---|---|---|
| Controlador | Empresa | Decide finalidade dos dados de candidatos que recebe |
| Operador | HireBridge | Trata em nome da empresa |
| Controlador independente | HireBridge | Conta, billing, analytics próprio |
| Encarregado (DPO) | Indicado | Canal com titulares e ANPD |

### 9.2 Bases legais

| Tratamento | Base |
|---|---|
| Cadastro e uso | Execução de contrato |
| Candidatura | Consentimento + procedimentos preliminares |
| Talent pool | Consentimento |
| Marketing | Consentimento |
| Analytics agregado | Legítimo interesse |
| Segurança | Legítimo interesse / obrigação legal |
| Fiscal | Obrigação legal |

### 9.3 Princípios

- Finalidade específica.
- Minimização.
- Transparência.
- Segurança.
- Prevenção.
- Não discriminação.
- Prestação de contas.

### 9.4 Direitos do titular

| Direito | Como |
|---|---|
| Confirmação/acesso | Exportação em `/app/privacidade` |
| Correção | Edição de perfil |
| Anonimização/bloqueio | Solicitação ao DPO |
| Eliminação | Exclusão de conta |
| Portabilidade | JSON + PDF |
| Informação | Política de privacidade |
| Revogação | Preferências de consentimento |

Prazo: **15 dias**. Identidade verificada antes de atender.

### 9.5 Retenção

| Dado | Prazo | Ação |
|---|---|---|
| Conta ativa | Enquanto ativa | — |
| Candidatura | 24 meses após encerramento | Anonimizar |
| Currículo | Conta + 6 meses | Excluir |
| Talent pool | 12 meses | Expirar/renovar |
| Auditoria | 2 anos | Excluir partição |
| Analytics | 25 meses | Agregar/excluir |
| Financeiro | 5 anos | Reter |
| Backup | 30 dias | Expirar |
| Exclusão de conta | 30 dias de carência | Anonimizar |

### 9.6 Dados sensíveis

- PcD, gênero, raça e saúde são **opcionais**.
- Coletados apenas com consentimento explícito e finalidade definida.
- Acesso restrito a relatórios agregados (mínimo 5 por grupo).
- Nunca usados em matching ou ranking.
- Exibidos ao candidato e, se ele optar, em relatórios agregados.
- Retenção separada e exclusão facilitada.

### 9.7 Transferência internacional

- Provedores de IA, nuvem e e-mail podem processar fora do Brasil.
- Cláusulas contratuais padrão e avaliação de fornecedores.
- Informado na política de privacidade.
- Dados sensíveis não são enviados a provedores sem base legal e consentimento.

### 9.8 Incidentes

- Detecção → contenção → avaliação → notificação à ANPD e titulares quando risco relevante.
- Prazo: 72h para ANPD (Resolução CD/ANPD nº 15/2024).
- Registro de incidentes e postmortem.
- Comunicação clara, sem minimizar.

### 9.9 Governança

- Registro de operações (ROPA).
- RIPD para dados sensíveis e IA.
- Revisão anual de retenção.
- Treinamento da equipe.
- Contratos com operadores.
- DPO publicado.

---

## 10. Auditoria

### 10.1 Eventos auditados

- Login, logout, falha de login, MFA.
- Criação/alteração/exclusão de empresa, vaga, candidatura, proposta.
- Mudança de etapa e reprovação.
- Acesso a currículo e dados sensíveis.
- Exportação e exclusão LGPD.
- Ações de SuperAdmin e impersonation.
- Alteração de plano, créditos e feature flags.
- Webhooks e falhas de integração.
- Alteração de permissões.

### 10.2 Estrutura

```json
{
  "id": 123,
  "actorUserId": "...",
  "actorRole": "admin",
  "companyId": "...",
  "action": "application.stage_changed",
  "entityType": "application",
  "entityId": "...",
  "before": { "stage": "screening" },
  "after": { "stage": "interview" },
  "ip": "189.***.***.10",
  "requestId": "req_...",
  "reason": null,
  "createdAt": "2026-12-11T14:00:00Z"
}
```

### 10.3 Garantias

- Append-only (sem UPDATE/DELETE).
- Partição mensal.
- Retenção de 2 anos.
- Acesso restrito ao SuperAdmin.
- Exportação para investigação.
- Alertas para ações suspeitas.

---

## 11. Segurança de infraestrutura

| Controle | Implementação |
|---|---|
| TLS | Caddy/Render, HSTS, TLS 1.2+ |
| Rede | Serviços privados, sem porta pública para DB |
| Banco | Usuário de app com least privilege; RLS |
| Storage | Bucket privado, sem listagem pública |
| Secrets | Vault/env, rotação, sem commit |
| Acesso | MFA no GitHub/Render; princípio do menor privilégio |
| Logs | Sem PII; retenção; acesso restrito |
| Backup | Criptografado; restore testado |
| Dependências | Dependabot, SCA, lockfile |
| Imagens | Base mínima, non-root, scan |
| CI/CD | Branch protection, review, segredos mascarados |

### 11.1 Ambientes

- Staging com dados anonimizados.
- Produção sem acesso direto de desenvolvedor.
- Acesso a produção via break-glass auditado.
- Nunca copiar produção para local.

### 11.2 Continuidade

- RPO 24h / RTO 4h (MVP).
- RPO 1h / RTO 1h (Scale).
- Backup diário + teste trimestral.
- Runbook de restore.

---

## 12. Secure SDLC

### 12.1 Práticas

- Threat modeling por feature.
- Code review obrigatório.
- Análise estática (Roslyn analyzers, ESLint security).
- SCA (Dependabot, Snyk).
- SAST no CI.
- DAST trimestral.
- Pentest antes do GA e anual.
- Testes de segurança automatizados.
- Segredos escaneados (gitleaks).

### 12.2 Definition of Security Done

- [ ] AuthZ testada (incluindo IDOR).
- [ ] Validação de entrada.
- [ ] Sem PII em logs.
- [ ] Rate limit aplicado.
- [ ] Auditoria do evento.
- [ ] Dependências sem CVE crítica.
- [ ] Feature flag para rollback.
- [ ] Documentação de privacidade atualizada.

### 12.3 Revisão de código

Checklist:

- `company_id` sempre validado?
- Consulta usa filtro/RLS?
- Permissão verificada no handler?
- Dados sensíveis mascarados?
- Erro não vaza detalhe?
- Upload validado?
- URL externa validada?
- Teste de isolamento incluído?

---

## 13. Resposta a incidentes

### 13.1 Severidades

| Nível | Exemplo | Prazo de resposta |
|---|---|---|
| **SEV-1** | Vazamento de dados, indisponibilidade total | 15 min |
| **SEV-2** | Acesso indevido limitado, pagamento quebrado | 1h |
| **SEV-3** | Falha parcial, IA indisponível | 4h |
| **SEV-4** | Bug sem impacto crítico | 1 dia |

### 13.2 Processo

```text
Detecção → Triagem → Contenção → Erradicação → Recuperação → Comunicação → Postmortem
```

1. **Detecção:** alerta, denúncia ou monitoramento.
2. **Triagem:** severidade, escopo, dados afetados.
3. **Contenção:** revogar tokens, bloquear IP, desativar feature.
4. **Erradicação:** corrigir causa, rotacionar segredos.
5. **Recuperação:** restaurar serviço, validar.
6. **Comunicação:** ANPD/titulares se aplicável; clientes.
7. **Postmortem:** em 5 dias, sem culpa, com ações.

### 13.3 Contatos

- Incidente: `incidentes@hirebridge.com.br`.
- Privacidade: `privacidade@hirebridge.com.br`.
- DPO: publicado no site.
- Jurídico: sob demanda.

### 13.4 Evidências

- Preservar logs e snapshots.
- Cadeia de custódia.
- Não apagar dados antes da análise.
- Registrar timeline.

---

## 14. Checklist de segurança por release

- [ ] AuthN/AuthZ testados.
- [ ] IDOR em todos os recursos novos.
- [ ] RLS aplicada em tabelas novas.
- [ ] Sem segredo no código.
- [ ] Dependências atualizadas.
- [ ] Headers de segurança.
- [ ] Rate limit em endpoints novos.
- [ ] Upload validado.
- [ ] Logs sem PII.
- [ ] Auditoria de ações sensíveis.
- [ ] Consentimento e retenção.
- [ ] Backup e restore válidos.
- [ ] Feature flag e rollback.
- [ ] Pentest/DAST quando aplicável.

---

## 15. Documentos relacionados

- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
- [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md)
- [MODELAGEM_BANCO.md](MODELAGEM_BANCO.md)
- [API_REFERENCE.md](API_REFERENCE.md)
- [IA_E_MATCHING.md](IA_E_MATCHING.md)
- [TEST_PLAN.md](TEST_PLAN.md)
- [DEPLOY.md](DEPLOY.md)
