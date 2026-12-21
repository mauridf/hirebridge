# LGPD — HireBridge

## Papéis
- **Controlador:** empresa (dados de candidatos que recebe).
- **Operador:** HireBridge (trata em nome da empresa).
- **Controlador independente:** HireBridge (conta, billing, analytics próprio).
- **Encarregado (DPO):** privacidade@hirebridge.com.br.

## Bases legais
| Tratamento | Base |
|---|---|
| Cadastro e uso | Execução de contrato |
| Candidatura | Consentimento + procedimentos preliminares |
| Talent pool | Consentimento |
| Marketing | Consentimento |
| Analytics agregado | Legítimo interesse |
| Segurança | Legítimo interesse / obrigação legal |
| Fiscal | Obrigação legal |

## Direitos do titular
| Direito | Como |
|---|---|
| Confirmação/acesso | Exportação em `/app/privacidade` |
| Correção | Edição de perfil |
| Anonimização/bloqueio | Solicitação ao DPO |
| Eliminação | Exclusão de conta (`DELETE /candidates/me`) |
| Portabilidade | JSON + PDF (`GET /candidates/me/export`) |
| Informação | Política de privacidade |
| Revogação | Preferências de consentimento (`/me/consents`) |

Prazo: **15 dias**. Identidade verificada antes de atender.

## Retenção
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

## Dados sensíveis
- PcD, gênero, raça e saúde são **opcionais**.
- Coletados apenas com consentimento explícito e finalidade definida.
- Acesso restrito a relatórios agregados (mínimo 5 por grupo).
- Nunca usados em matching ou ranking.

## Incidentes
- Detecção → contenção → avaliação → notificação à ANPD e titulares quando risco relevante.
- Prazo: 72h para ANPD (Resolução CD/ANPD nº 15/2024).
- Registro de incidentes e postmortem.

## Governança
- Registro de operações (ROPA).
- RIPD para dados sensíveis e IA.
- Revisão anual de retenção.
- Treinamento da equipe.
- Contratos com operadores.
- DPO publicado.