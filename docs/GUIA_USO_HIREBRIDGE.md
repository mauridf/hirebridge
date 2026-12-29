# Guia de Uso — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Público:** usuários finais, sucesso do cliente e suporte.

---

## 1. Visão geral

O HireBridge tem três experiências:

| Persona | Onde entra | Para quê |
|---|---|---|
| **Empresa / Gestor** | `/empresa` | Publicar vagas, gerir candidatos, landing page e métricas |
| **Candidato** | `/app` | Perfil, currículo ATS, candidaturas e entrevistas |
| **SuperAdmin** | `/admin` | Cockpit, moderação, receita, LGPD e saúde |

O visitante acessa vagas e landing pages sem login.

---

## 2. Primeiros passos (SuperAdmin)

1. Acesse `/admin` com a conta criada no deploy.
2. Ative o MFA (obrigatório).
3. Confira os planos em **Planos**.
4. Confira as skills iniciais em **Configurações → Skills**.
5. Revise as feature flags.
6. Cadastre a primeira empresa parceira ou convide um design partner.
7. Verifique o uso de IA e o custo.
8. Configure alertas de saúde.

### Checklist do primeiro dia

- [ ] MFA ativo.
- [ ] E-mail transacional testado.
- [ ] Pagamento em sandbox testado.
- [ ] Landing page de teste publicada.
- [ ] Candidatura de teste concluída.
- [ ] Backup validado.
- [ ] Logs e Sentry recebendo eventos.

---

## 3. Empresa (gestor de vagas)

### 3.1 Criar conta e empresa

1. Acesse `/cadastro/empresa`.
2. Informe nome, e-mail, senha e nome da empresa.
3. Confirme o e-mail.
4. Complete o perfil da empresa:
   - Nome fantasia e razão social.
   - Segmento e porte.
   - Endereço (digite o CEP e confirme).
   - Contato e site.
   - Logo e capa.
   - Sobre e cultura.
5. Escolha o plano (trial Growth de 14 dias).
6. Publique a primeira vaga.

**Tempo-alvo:** menos de 10 minutos.

### 3.2 Publicar uma vaga

1. **Vagas → Nova vaga**.
2. Passo 1 — Dados: título, área, senioridade, formação.
3. Passo 2 — Modelo: presencial/híbrido/remoto, período, contrato, localização, salário.
4. Passo 3 — Conteúdo: descrição, responsabilidades, requisitos, benefícios, skills.
5. Passo 4 — Processo: etapas, perguntas de triagem, prazo, contato.
6. Revise o preview.
7. Clique em **Publicar**.

O sistema gera:

- Página pública da vaga.
- Link na landing da empresa.
- Entrada na busca (se pública).
- JSON-LD para Google Jobs.

### 3.3 Gerir candidaturas

1. **Vagas → {vaga} → Pipeline**.
2. Veja o kanban por etapa.
3. Clique no candidato para abrir o perfil.
4. Leia o match e o currículo.
5. Adicione uma nota interna.
6. Mova para a próxima etapa.
7. Agende a entrevista.
8. Envie a proposta.

**Dica:** use o filtro “SLA estourado” para priorizar.

### 3.4 Entrevistas

1. Abra a candidatura.
2. **Agendar entrevista**.
3. Escolha data, duração, modalidade e entrevistadores.
4. O candidato recebe convite por e-mail com `.ics`.
5. Após a entrevista, preencha o scorecard.
6. O feedback fica visível apenas para a empresa.

### 3.5 Proposta e contratação

1. Na candidatura, clique em **Criar proposta**.
2. Informe cargo, salário, benefícios, contrato e início.
3. Defina a validade.
4. Envie.
5. O candidato aceita ou recusa.
6. Ao aceitar, a candidatura vira **Contratado**.
7. Se todas as vagas forem preenchidas, a vaga fecha.

### 3.6 Landing page

1. **Landing page**.
2. Edite headline, sobre, cultura, benefícios e seções.
3. Use o preview.
4. Clique em **Publicar**.
5. Copie o link e compartilhe.
6. Veja as métricas de visitas e conversão.

**Dica:** publique a landing antes de divulgar a vaga.

### 3.7 Equipe

1. **Equipe → Convidar**.
2. Informe e-mail e papel.
3. O convite expira em 7 dias.
4. O membro define a senha e aceita.
5. Remova o acesso a qualquer momento.

### 3.8 Multiempresa

1. No topo, clique no nome da empresa.
2. Selecione outra empresa.
3. O sistema recarrega apenas os dados dela.
4. Nenhuma informação é misturada.

**Regra:** se você não vê uma empresa, seu acesso foi removido ou expirou.

### 3.9 Analytics

- **Início:** visão geral.
- **Analytics → Funil:** conversão por etapa.
- **Analytics → Vagas:** comparativo.
- **Relatórios:** exportação.

Métricas principais:

- Vagas ativas.
- Candidaturas.
- Tempo por etapa.
- Time-to-hire.
- Origem.
- Conversão da landing.

---

## 4. Candidato

### 4.1 Criar conta

1. Acesse `/cadastro/candidato`.
2. Informe nome, e-mail, senha e telefone.
3. Aceite os termos e a privacidade.
4. Confirme o e-mail.
5. Complete o perfil.

### 4.2 Perfil

Preencha:

- Headline e resumo.
- Experiências.
- Formação.
- Skills e idiomas.
- Certificações e projetos.
- Preferências.
- Links (LinkedIn, GitHub, portfólio).

A completude aparece no dashboard. Com **40%** você já pode se candidatar.

### 4.3 Currículo ATS

1. **Currículos → Novo**.
2. Escolha um template.
3. Selecione a vaga-alvo (opcional).
4. Revise as seções.
5. Veja o **score ATS**.
6. Aplique as sugestões.
7. Exporte em PDF ou DOCX.

**O que o score mede:**

| Dimensão | Peso |
|---|---|
| Parseabilidade | 25 |
| Palavras-chave | 25 |
| Experiência | 20 |
| Formatação | 15 |
| Completude | 15 |

**Regra de ouro:** o HireBridge nunca inventa experiência. Ele reorganiza e destaca o que você já tem.

### 4.4 Candidatar-se

1. Encontre a vaga na busca ou na landing.
2. Clique em **Candidatar-se**.
3. Se não estiver logado, crie a conta ou entre.
4. Você volta para a vaga automaticamente.
5. Escolha o currículo.
6. Responda à triagem.
7. Envie.

Você pode acompanhar em **Candidaturas**.

### 4.5 Acompanhar

- **Candidaturas:** status e timeline.
- **Entrevistas:** data, link e detalhes.
- **Propostas:** detalhe e aceite.
- **Recomendadas:** vagas com match.
- **Alertas:** filtros salvos.

### 4.6 Privacidade

- **Perfil privado:** só você vê.
- **Somente candidaturas:** empresas com as quais você se candidatou.
- **Público:** qualquer pessoa com o link (opt-in).

Você pode:

- Exportar seus dados.
- Excluir a conta.
- Revogar consentimentos.
- Sair do banco de talentos.

---

## 5. SuperAdmin

### 5.1 Cockpit

Acesse `/admin/cockpit` para ver:

- MRR, ARR, churn.
- Empresas ativas, trial e suspensas.
- Candidatos e vagas.
- Candidaturas e contratações.
- Uso e custo de IA.
- Moderação e LGPD.
- Saúde do sistema.

### 5.2 Empresas

- Buscar, filtrar e abrir.
- Ver plano, uso e vagas.
- Suspender/reativar.
- Conceder créditos.
- Ver auditoria.

### 5.3 Moderação

1. Abra **Moderação**.
2. Analise a denúncia.
3. Veja a vaga e o histórico.
4. Decida: manter, pausar ou remover.
5. Registre o motivo.
6. Notifique a empresa.

### 5.4 LGPD

1. Abra **LGPD**.
2. Veja solicitações e prazos.
3. Processe exportação ou exclusão.
4. Anexe o arquivo quando aplicável.
5. Conclua com registro.

### 5.5 Auditoria

- Filtre por ator, empresa, ação e data.
- Veja o diff antes/depois.
- Exporte para investigação.
- Nunca edite registros.

### 5.6 Feature flags

- Ative por percentual.
- Restrinja por empresa.
- Desligue em incidente.
- Toda alteração é auditada.

---

## 6. Jornadas transversais

### 6.1 Candidato vindo da landing

```text
Link → Landing → Vaga → Candidatar-se → Cadastro/Login
→ Volta à vaga → Currículo → Candidatura
```

O sistema guarda a intenção por 30 minutos. Você não perde a vaga.

### 6.2 Empresa com várias unidades

- Cadastre cada unidade em **Locais**.
- A vaga aponta para uma localização primária.
- O mapa mostra todas.

### 6.3 Convite de equipe

- O convite é por e-mail e expira em 7 dias.
- O papel define o que a pessoa pode fazer.
- Remover o membro revoga o acesso imediatamente.

### 6.4 IA

- Todo conteúdo gerado é **rascunho**.
- Revise antes de publicar.
- A IA não decide contratação.
- O uso consome créditos do plano.

### 6.5 Exportação de dados

- Candidato: **Privacidade → Exportar**.
- Prazo: até 15 dias.
- Formato: JSON + PDF.
- Link expira em 72h.

---

## 7. Comandos rápidos por situação

| Situação | O que fazer |
|---|---|
| “Não recebo candidatos” | Publique a landing, compartilhe o link, revise o salário e as skills |
| “A vaga não aparece na busca” | Verifique se está publicada e pública |
| “O candidato não consegue se candidatar” | Verifique e-mail verificado, perfil mínimo e se a vaga está aberta |
| “O e-mail não chegou” | Verifique spam, reenvie, confira o endereço |
| “Quero trocar de empresa” | Clique no seletor no topo |
| “O score ATS está baixo” | Veja as sugestões e adicione keywords que você realmente tem |
| “A proposta expirou” | Crie uma nova proposta |
| “Preciso excluir meus dados” | Privacidade → Excluir conta |
| “A IA está indisponível” | Tente novamente; o fluxo manual continua |
| “O pagamento não caiu” | Verifique faturas e o webhook no painel |

---

## 8. Regras de ouro

1. **Nunca compartilhe sua senha.**
2. **Ative MFA** se for admin.
3. **Revise todo conteúdo de IA.**
4. **Não inclua dados sensíveis** sem necessidade.
5. **Use o seletor de empresa** antes de analisar métricas.
6. **Não reprove sem motivo** — o candidato merece retorno.
7. **Mantenha a vaga atualizada**; vaga antiga afasta candidato.
8. **Publique a landing** antes de divulgar.
9. **Confira o currículo** antes de enviar.
10. **Respeite a privacidade** do candidato.

---

## 9. Perguntas frequentes

**O HireBridge é gratuito?**
Sim. Há plano Free para empresa e candidato. O Pro/Growth libera mais recursos.

**Preciso de cartão para o trial?**
Não. O trial de 14 dias não exige cartão.

**Posso ter mais de uma empresa?**
Sim. O seletor troca o contexto e isola os dados.

**O candidato pode se candidatar sem currículo pronto?**
Sim, com perfil mínimo de 40%. Ele pode completar depois.

**O currículo é realmente ATS?**
Sim: uma coluna, sem foto/tabela, texto selecionável, headings padrão, PDF/DOCX.

**A IA pode reprovar um candidato?**
Não. A IA sugere e explica; a decisão é humana.

**Meus dados são usados para treinar IA?**
Não. Os provedores são contratados com cláusula de não treinamento.

**Como excluo minha conta?**
Em **Privacidade → Excluir conta**. Há 30 dias de carência.

**A empresa vê meu telefone?**
Somente se você se candidatar ou autorizar a busca de talentos.

**Posso usar meu domínio na landing?**
Sim, no plano Scale, com verificação de DNS.

**O que acontece se eu cancelar?**
Você mantém o acesso até o fim do período pago.

**Como falo com o suporte?**
`suporte@hirebridge.com.br` ou **Ajuda** no app.

---

## 10. Glossário de uso

| Termo | Significado |
|---|---|
| **Vaga** | Oportunidade publicada pela empresa |
| **Candidatura** | Inscrição do candidato em uma vaga |
| **Pipeline** | Etapas do processo seletivo |
| **Triagem** | Primeira avaliação |
| **Score ATS** | Nota de legibilidade/aderência do currículo |
| **Match** | Compatibilidade entre candidato e vaga |
| **Landing page** | Página pública de carreiras da empresa |
| **Talent pool** | Banco de talentos |
| **Proposta** | Oferta formal de contratação |
| **Intent** | Vaga preservada após login/cadastro |
| **Crédito de IA** | Unidade de uso de IA |
| **Trial** | Período gratuito de 14 dias |

---

## 11. Atalhos de teclado

| Atalho | Ação |
|---|---|
| `g` `d` | Ir para o dashboard |
| `g` `v` | Ir para vagas |
| `g` `c` | Ir para candidaturas |
| `g` `p` | Ir para o perfil |
| `n` | Nova vaga (empresa) |
| `/` | Focar busca |
| `Esc` | Fechar modal |
| `Ctrl/Cmd + Enter` | Salvar formulário |
| `?` | Ajuda de atalhos |

---

## 12. Suporte

| Canal | Uso | SLA |
|---|---|---|
| **Ajuda no app** | FAQ e tutoriais | Imediato |
| `suporte@hirebridge.com.br` | Dúvidas e problemas | 24h (Growth) / 4h (Scale) |
| `privacidade@hirebridge.com.br` | LGPD | 15 dias |
| `incidentes@hirebridge.com.br` | Segurança | 4h |
| Status | `status.hirebridge.com.br` | — |

---

## 13. Documentos relacionados

- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
- [documento_HireBridge.md](documento_HireBridge.md)
- [Proposta_Tela_HireBridge.md](Proposta_Tela_HireBridge.md)
- [SECURITY.md](SECURITY.md)
- [FAQ no site](https://hirebridge.com.br/ajuda)
