# Memora — Modelo de ameaças e requisitos de privacidade (MEM-002)

> Autor: A09 (segurança/privacidade). Data: 2026-10-24. Escopo: revisão estática do repositório em F0.
> **Aviso:** este documento NÃO é parecer jurídico. Os itens de LGPD e das lojas são *requisitos a validar*
> com o jurídico/DPO e com a documentação oficial vigente da Apple e do Google.
>
> **Revisado contra `MEMORA_PROJECT.md` v2.0 em 2026-10-24 00:2x (UTC-3).** Ajustes na seção 1.1 (escopo/fases),
> novas superfícies em 2.10–2.12 e bloqueadores de F1 atualizados na seção 7.

## 1. Resumo do estado

- Primeira versão baseada em `AGENTS.md` + código; depois revisada contra `MEMORA_PROJECT.md` (ver 1.1). `IMPLEMENTATION_STATUS.md` e `docs/adr/` ainda inexistentes/vazios.
- Existe: API NestJS (`services/api`) com JWT (jose), captura → upload presignado S3 → `complete` → pipeline mock (STT/extrator mock) → memórias com evidência → busca FTS extrativa; worker BullMQ; migração `0001_init`; app Expo apenas com healthcheck; `docker-compose` local. `.github/workflows/` vazio.
- Não existe ainda: STT/LLM/embeddings reais, busca vetorial, ações externas, login/armazenamento de token no mobile, gravação de áudio no device, exportação, exclusão de conta, retenção, backups.
- Pontos positivos: `userId` sempre do claim `sub` (`verifier.ts:28`); todos os métodos do repositório filtram por `user_id`; 404 para recurso de outro usuário (`controllers.ts:80`); erros/validação não ecoam valores (`zod.pipe.ts:9`, `error.filter.ts:27`); `consentAcknowledged: true` obrigatório (`contracts/src/index.ts:37`); SSE no presign (`infra.ts:79`) e no bucket local; HS256 bloqueado em `production` (`config/src/index.ts:29`).

## 1.1 Alinhamento com MEMORA_PROJECT.md (escopo e fases)

- **F1 (núcleo) inclui** (§3, §19): captura autorizada em iOS/Android, **STT real**, **resumo/extração por LLM**, tarefas, memórias, **chat com fonte**, **lembretes** (push) e identidade com **dispositivos** e recuperação de conta. Ou seja, F1 já traz LLM real, ferramentas internas (`memory.search`, `tasks.*`, `lists.add`, `reminders.*`) e push — não só STT.
- **Fases posteriores:** importação multimodal/OCR, correções avançadas e fila offline (F2); integrações OAuth (calendário/email), automações, `messages.send`, digest/proatividade (F3); captura prolongada/background, modelos locais, wearables (F4); billing (F2–3/F5); compartilhamento de memórias (F4). Essas superfícies ficam modeladas aqui, mas **não** bloqueiam F1.
- **Fora de escopo garantido** (§3): escuta 24/7, captura de chamadas, leitura irrestrita de outros apps, biometria silenciosa, ações financeiras automáticas — tratar qualquer tentativa como violação de requisito.
- **Provedores:** auth = Supabase Auth **ou** outro OIDC (decisão aberta, §23); STT/LLM/embeddings/OCR via adaptadores, fornecedores e região de hospedagem ainda indefinidos; observabilidade OpenTelemetry + **Sentry** (sem conteúdo sensível); secrets manager; deploy em containers com banco gerenciado. Treino com conversas só com **opt-in separado** (§16).
- **Modelo de dados alvo** (§8) acrescenta `sources` (evidência por `source_id`, não `session_id`), `devices.push_token_encrypted`, `media_assets.encryption_key_ref`, `action_requests` (risk, `approval_expires_at`, `idempotency_key`), `integrations.encrypted_token_ref`, `deletion_jobs`. A migração atual ainda não tem esses campos.
- **Release gates do projeto** (§18) coincidem com este doc: sem acesso cross-user, captura visível, deleção/exportação verificadas, autorização de ações, revisão de lojas.

## 2. Modelo STRIDE por superfície

Legenda: S=Spoofing, T=Tampering, R=Repudiation, I=Information disclosure, D=DoS, E=Elevation of privilege.

### 2.1 Captura (device)
| | Ameaça | Controle exigido |
|---|---|---|
| S/I | Gravação clandestina ou de terceiros sem ciência | Gravação só em primeiro plano iniciada por gesto explícito; indicador visual persistente + indicador do SO; sem gravação de chamadas; nada de bypass de permissões (AGENTS.md). |
| I | Terceiros gravados sem consentimento | Tela de aviso por sessão ("informe as pessoas presentes"), registro em `consents` com `policy_version` e propósito; opção de excluir trechos/participantes; não usar voz de terceiros para biometria/diarização identificada sem base legal. |
| T/R | Cliente falsifica `consentAcknowledged` | O literal `true` só prova o clique; vincular captura a um registro em `consents` (id + versão) e auditar. |
| I | Áudio local em cache não cifrado / backup do SO | Arquivo no sandbox com proteção de dados (iOS `NSFileProtectionComplete`), excluir após upload confirmado, excluir do backup iCloud/Android Auto Backup. |
| D | Gravação longa esgotando bateria/armazenamento | Limites de duração/tamanho e aviso. |

### 2.2 Upload
| | Ameaça | Controle exigido |
|---|---|---|
| T | Upload de conteúdo diferente/maior | Presign já fixa `ContentLength`, `ContentType`, `ChecksumSHA256` e TTL 300 s (`infra.ts:72-81`). **Falta**: `complete` verificar HEAD do objeto (existe, tamanho, checksum) e registrar `media_assets`. |
| E | Chave de objeto de outro usuário | Chave derivada no servidor (`controllers.ts:102`) — ok. Manter; nunca aceitar key do cliente. |
| I | URL presignada vazada em logs/proxy | Não logar URLs; TTL curto; TLS obrigatório. |
| D | Reemissão ilimitada de URLs / filas | Rate limit por usuário e por IP; quota de armazenamento. |
| I | `userId` (sub OIDC) na chave do objeto | Preferir id interno opaco em vez do `sub` do provedor. |

### 2.3 Storage (Postgres, S3, Redis)
| | Ameaça | Controle exigido |
|---|---|---|
| I | Dados em repouso legíveis | S3 SSE (preferir SSE-KMS com chave por ambiente), disco/DB cifrados no provedor, backups cifrados. Avaliar criptografia em nível de aplicação para transcrições. |
| I | Tráfego em claro | TLS em API, Postgres (`sslmode=verify-full`), Redis (`rediss://`), S3. Hoje nada força TLS (`config/src/index.ts:10-11`). |
| I | Serviços locais expostos | `docker-compose.yml:10,18,28` publica 5432/6379/9000/9001 em todas as interfaces; Redis sem senha. Ligar a `127.0.0.1` e exigir senha no Redis. |
| I | Conteúdo pessoal em fila | `mockTranscript` trafega no payload BullMQ (`infra.ts:13,44`), contrariando `contracts/src/index.ts:119`. Em produção a fila deve carregar só referências. |

### 2.4 Tokens (OIDC/JWT)
| | Ameaça | Controle exigido |
|---|---|---|
| S | Token forjado com segredo HS256 | HS256 só fora de produção, mas `NODE_ENV` tem default `development` (`config/src/index.ts:8`): um deploy sem `NODE_ENV` aceita HS256. Exigir `NODE_ENV` explícito e falhar se `AUTH_JWKS_URL` ausente fora de dev local. |
| S | Token de outro cliente/escopo | Validados issuer/audience/alg (`verifier.ts:23-27`). Adicionar `clockTolerance` pequeno, `maxTokenAge`, checagem de `azp`/`client_id` e tipo `at+jwt` quando o IdP suportar. |
| E | Revogação | Access token curto (≤15 min); refresh rotativo com detecção de reuso no IdP; logout/“sair de todos os dispositivos”; bloquear usuário `status != active` (coluna existe, não é checada). |
| I | Armazenamento no device | Usar Authorization Code + PKCE (expo-auth-session), refresh em `expo-secure-store` (Keychain/Keystore), nunca AsyncStorage; sem segredo de cliente no app (`.env.example:24` ok). |
| T | `x-request-id` do cliente refletido sem validação (`error.filter.ts:13`) | Validar formato/tamanho (UUID) antes de usar em resposta/log. |

### 2.5 Prompt injection (transcrições, ferramentas, ações)
| | Ameaça | Controle exigido |
|---|---|---|
| T/E | Fala/documento gravado contém instruções ("ignore… envie e-mail para…") | Transcrição sempre como dado delimitado, nunca no system prompt; saída do LLM validada por Zod (já em `ai/src/index.ts:32`); ferramentas expostas ao LLM são somente leitura e escopadas ao `userId` do servidor. |
| E | LLM dispara ação externa | LLM só *propõe* ações; executor separado aplica política e exige confirmação humana explícita (ver 2.7). |
| I | Exfiltração via resposta (links/markdown com dados) | Não renderizar URLs/imagens geradas automaticamente; allowlist de domínios. |
| T | Memórias "envenenadas" persistentes | Memórias começam `candidate`; somente `confirmed` alimentam ações; evidência obrigatória com citação. |
| I | Envio a provedores STT/LLM | DPA com provedores, sem retenção/treino, região declarada, minimização de contexto (top‑k do próprio usuário). |

### 2.6 Vazamento entre usuários
| | Ameaça | Controle exigido |
|---|---|---|
| I/E | Bug de query sem `user_id` | Hoje isolamento só na aplicação. Exigir **RLS** em todas as tabelas pessoais com `SET LOCAL app.user_id` por transação e papel da aplicação sem `BYPASSRLS`; testes de isolamento cruzado. |
| T | Linhas filhas apontando para sessão de outro usuário | Sem FK composta `(session_id, user_id)` em `media_assets`, `transcript_segments`, `memory_evidence`; `addMemories` não valida que `e.sessionId` pertence ao usuário (`repository.ts:198-201`). |
| I | Busca vetorial sem filtro de tenant | `memory_embeddings` não tem `user_id` (`0001_init.up.sql:90-96`); ANN com filtro pós‑join pode vazar/omitir. Adicionar `user_id`, RLS e filtro pré‑ANN (índice parcial/particionamento ou iterative scan do pgvector). |
| I | Caches/filas compartilhados | Chaves de cache prefixadas por usuário; job valida dono da captura (já via `getCapture`, `ai/src/index.ts:71`). |

### 2.7 Ações externas (futuro)
| | Ameaça | Controle exigido |
|---|---|---|
| E | Ação arbitrária pelo agente | Catálogo fechado de ações com schema; motor de política (allow/deny por tipo, destinatário, valor); confirmação na UI mostrando conteúdo final exato; idempotência. |
| R | Usuário nega ter autorizado | `audit_events` com quem, o quê, quando, hash do payload confirmado; imutável (append-only). |
| S/I | Tokens OAuth de terceiros | Cifrados (KMS), escopo mínimo, revogáveis, nunca no prompt nem no device. |

### 2.8 Backups
| | Ameaça | Controle exigido |
|---|---|---|
| I | Backup não cifrado / acesso amplo | Backups cifrados, contas separadas, acesso com MFA e auditoria. |
| — | Dados excluídos sobrevivem em backup | Política documentada: expiração de backups em ≤ N dias, lista de supressão (tombstones) reaplicada em restore, informada ao titular. |
| D | Restore sem teste | Restore testado periodicamente. |

### 2.9 Logs/telemetria
| | Ameaça | Controle exigido |
|---|---|---|
| I | Conteúdo pessoal em logs | Worker loga resultado do job (`worker main`, `worker.on('completed', … r)`) — hoje só contagens, ok; manter allowlist de campos. Proibir logar corpo, transcrição, URL presignada, tokens. |
| I | SDKs de analytics/crash coletando PII | Sem SDKs de terceiros até haver revisão; scrubbing em crash reports; opt-in. |
| R | Falta de trilha | Auditar acesso/exclusão/exportação; `audit_events` sem `user_id` indexado nem retenção. |

### 2.10 Ferramentas internas e aprovações (F1)
| | Ameaça | Controle exigido |
|---|---|---|
| E | LLM cria/altera tarefas, listas, lembretes por instrução injetada numa transcrição | Ferramentas internas também passam pelo policy engine; criação a partir de transcrição vira **proposta** (`action_requests`) revisável; limites por usuário/hora. |
| T/R | **Replay de aprovação** (§16) | Aprovação vinculada a `action_request_id` + hash dos args + `approval_expires_at` curto + uso único; `idempotency_key` única no banco. |
| E | Ferramenta sem escopo de tenant | Executor injeta `userId` do servidor; args do LLM nunca carregam `user_id`. |

### 2.11 Notificações push e dispositivos (F1)
| | Ameaça | Controle exigido |
|---|---|---|
| I | Conteúdo de memória/lembrete na tela bloqueada ou nos servidores APNs/FCM | Payload mínimo (id + texto genérico), conteúdo buscado autenticado no app; opção de ocultar prévia. |
| S/I | Push token de outro usuário/dispositivo antigo | `devices` por usuário, token cifrado, removido no logout/exclusão; envio checa dono. |
| D | Spam de notificações | Quiet hours, deduplicação, limites. |

### 2.12 Superfícies de fases futuras (não bloqueiam F1)
- **Multimodal/OCR (F2):** documentos/imagens/links como vetores de injeção; scanning de anexos (§16); SSRF ao buscar URLs (fetch isolado, allowlist, sem rede interna).
- **Fila offline (F2–3):** SQLite cifrado com chave no Keychain/Keystore; reconciliação idempotente.
- **Integrações OAuth/webhooks (F3):** scopes mínimos, tokens em KMS, revogação; webhooks com assinatura, anti‑replay e deduplicação (§14).
- **Captura prolongada (F4):** só se aprovada por política/testes; indicador e notificação persistentes.
- **Admin/suporte:** acesso mínimo, MFA, auditado, sem leitura de conteúdo por padrão (§6, §16).
- **Compartilhamento (F4):** ACL por memória; reavaliar RLS para leitura compartilhada.

## 3. Achados concretos no código atual

| # | Sev. | Arquivo:linha | Achado | Correção sugerida |
|---|---|---|---|---|
| F1 | **Alta** | `packages/database/migrations/0001_init.up.sql` (todo) | Sem RLS; isolamento depende só de `WHERE user_id` na aplicação. | RLS + papel sem BYPASSRLS + testes cruzados. |
| F2 | **Alta** | `packages/database/src/repository.ts:252-266`; `0001_init.up.sql:39-49` | Exclusão de captura não remove o blob S3 (e `media_assets` nunca é preenchido, então nem se sabe qual objeto apagar); auditoria gravada mesmo quando nada foi apagado. | Registrar `media_assets` no `complete`; exclusão via job idempotente que apaga blob (todas as versões) + derivados; auditar só sucesso. |
| F3 | **Alta** | `0001_init.up.sql:90-96` | `memory_embeddings` sem `user_id`; busca vetorial futura sem chave de tenant. | Adicionar `user_id` + RLS + filtro pré‑ANN. |
| F4 | **Alta** | `packages/config/src/index.ts:8,29`; `services/api/src/auth/verifier.ts:19,26` | Default `NODE_ENV=development` permite HS256 com segredo compartilhado se a variável faltar no deploy. | Exigir `NODE_ENV` explícito; HS256 só com flag `AUTH_DEV_MODE` + bind localhost. |
| F5 | Média | `repository.ts:198-201`; `0001_init.up.sql:41-42,52-53,81-82` | Sem FK composta com `user_id`; evidência pode referenciar sessão de outro usuário se o extrator errar. | FK `(session_id,user_id)` → `capture_sessions(id,user_id)`; validar no repositório. |
| F6 | Média | `services/api/src/controllers.ts:108-123` | `complete` não verifica que o áudio foi enviado (HEAD/checksum) antes de enfileirar. | HEAD no objeto, comparar tamanho/checksum, inserir `media_assets`. |
| F7 | Média | `services/api/src/infra.ts:13,44`; `services/worker/src/handler.ts` (JobData) | Transcrição (mock) no payload Redis, retida até 1000 jobs (`removeOnComplete:1000`). | Mock só em dev; em prod payload só com ids; `removeOnComplete: true`. |
| F8 | Média | `infrastructure/docker-compose.yml:10,18,28` | Postgres/Redis/MinIO expostos em 0.0.0.0; Redis sem senha; imagens `latest`. | `127.0.0.1:` nos ports, `requirepass`, pin de versões/digests. |
| F9 | Média | `0001_init.up.sql:24-31`; `repository.ts:145-146` | `consent_acknowledged_at` = `now()` do servidor sem vínculo a `consents`/versão de política; sem consentimento de terceiros. | `consent_id` FK + `policy_version` por sessão. |
| F10 | Média | `controllers.ts` (ausência) | Sem rate limit, sem limite de body global, sem helmet/CORS explícito. | `@nestjs/throttler`, limites de body, CORS restrito. |
| F11 | Baixa | `services/api/src/error.filter.ts:13` | `x-request-id` do cliente refletido sem validação. | Validar UUID/tamanho. |
| F12 | Baixa | `controllers.ts:102` | `sub` do IdP no caminho do objeto S3 (PII/identificador externo). | Id interno opaco. |
| F13 | Baixa | `0001_init.up.sql:98-105`; `repository.ts:262-264` | `audit_events` sem retenção definida; após exclusão de conta mantém `actor`=sub. | Pseudonimizar ator e definir retenção. |
| F14 | Info | `0001_init.up.sql:5-13` | `users.status` não é checado na autenticação. | Bloquear usuários suspensos/excluídos no guard. |
| F16 | Média | `0001_init.up.sql:81-88` vs `MEMORA_PROJECT.md` §8 | Divergência de schema: evidência por `session_id` (sem `sources`), sem `encryption_key_ref`, `devices`, `action_requests`, `deletion_jobs`. | Planejar migração antes de F1 para não retrabalhar exclusão/auditoria. |
| F15 | Info | `.github/workflows/` vazio | Sem CI: sem secret scanning, SCA, lint/testes obrigatórios. | gitleaks, `pnpm audit`/Dependabot, CodeQL. |

## 4. Controles exigidos (produto)

- **Consentimento:** granular por finalidade (gravação, processamento por IA/provedores, ações externas, analytics), versionado, revogável, com registro; aviso a terceiros antes de cada gravação.
- **Minimização:** enviar ao LLM só trechos necessários do próprio usuário; não guardar áudio após transcrição por padrão (opção do usuário); sem coleta de localização/contatos sem necessidade.
- **Retenção:** política por tipo (áudio, transcrição, memória, embeddings, logs, auditoria, backups) com expurgo automático por job; `retention_policy` hoje é só texto.
- **Exportação (portabilidade):** pacote JSON + áudios originais + memórias com evidência, gerado assíncrono, link de download de curta duração autenticado.
- **Correção:** editar/ocultar memória com versão (`memories.version`) e reprocessar embeddings.
- **Exclusão em cascata** (com `deletion_jobs` rastreável e SLA definido com jurídico/operações, §16): captura → segmentos → evidências → memórias órfãs → **embeddings** → **blobs S3 (todas as versões)** → cópias em provedores STT/LLM (se retidas) → caches/filas → **backups** (expiração + tombstone). Exclusão de conta idem + revogação de tokens OAuth de terceiros. Testes E2E que verifiquem cada camada.

## 5. Checklist LGPD (requisitos a validar — não é parecer jurídico)

- [ ] Base legal por finalidade (consentimento vs. execução de contrato) definida e documentada.
- [ ] Tratamento de dados de **terceiros** gravados (vozes/menções) — base legal e transparência.
- [ ] Dados sensíveis (saúde, religião, biometria de voz etc.) podem surgir nas transcrições: avaliar art. 11 e salvaguardas.
- [ ] Política de privacidade em pt-BR, clara, com finalidades, compartilhamento (provedores STT/LLM/nuvem), retenção e direitos.
- [ ] Atendimento a direitos do titular (acesso, correção, anonimização, portabilidade, eliminação, revogação, informação sobre compartilhamento) com prazos.
- [ ] Encarregado (DPO) e canal de contato.
- [ ] Transferência internacional (provedores fora do Brasil) e cláusulas aplicáveis.
- [ ] RIPD/DPIA para captura contínua de áudio e uso de IA.
- [ ] Registro das operações de tratamento.
- [ ] Plano de resposta a incidentes e comunicação à ANPD/titulares.
- [ ] Idade mínima / tratamento de dados de crianças e adolescentes (projeto exige política antes de aceitar público infantil).
- [ ] Opt-in separado para qualquer uso de conversas em treino de modelos.
- [ ] Não posicionar o app como dispositivo clínico (§2).
- [ ] Decisões automatizadas: transparência e revisão.
- [ ] Contratos/DPA com operadores (nuvem, STT, LLM) sem uso para treino.

## 6. Checklist App Store / Google Play (requisitos a validar com a documentação vigente)

- [ ] iOS: `NSMicrophoneUsageDescription` clara; indicador de microfone; modo background de áudio só se justificável e transparente.
- [ ] iOS: Privacy Nutrition Label e **Privacy Manifest** (`PrivacyInfo.xcprivacy`) com required‑reason APIs dos SDKs.
- [ ] iOS: exclusão de conta dentro do app (se houver criação de conta); Sign in with Apple se houver login social de terceiros.
- [ ] iOS/Android: divulgação de compartilhamento de dados com IA de terceiros e consentimento antes do envio.
- [ ] Android: permissão `RECORD_AUDIO` em tempo de execução; foreground service do tipo `microphone` com notificação persistente se gravar em segundo plano; declaração no Play Console.
- [ ] Google Play: formulário **Data safety** coerente com o comportamento real; link de política de privacidade; mecanismo de exclusão de conta também por web.
- [ ] Proibição de gravação de chamadas / captura oculta (políticas de ambas as lojas).
- [ ] Conteúdo gerado por IA: mecanismos de reporte/feedback quando aplicável.
- [ ] Testes em dispositivos reais antes de declarar qualquer recurso (AGENTS.md).

## 7. Riscos críticos que bloqueiam F1

> Atualizado após revisão contra `MEMORA_PROJECT.md`: F1 inclui LLM real, chat, tarefas/lembretes (ferramentas internas) e push, o que endurece os itens 5 e acrescenta 8–9.

F1 não deve iniciar com dados reais (STT/LLM/embeddings reais, áudio real de usuários) até que:

1. **RLS + FKs compostas por `user_id`** em todas as tabelas pessoais, incluindo `user_id` em `memory_embeddings`, com testes de isolamento cruzado (F1, F3, F5).
2. **Exclusão em cascata completa** via `deletion_jobs`: blob S3 registrado em `media_assets` e apagado, embeddings, filas e política de backups; exportação verificada (F2, F6, seção 4; gate do §18).
3. **Auth endurecida para produção**: provedor (Supabase/OIDC) decidido, `NODE_ENV` obrigatório, HS256 impossível fora de dev local, PKCE com refresh em SecureStore, checagem de `users.status`, gestão de dispositivos (F4, F14).
4. **Consentimento verificável**: sessão vinculada a `consents` versionado, aviso a terceiros e indicador de gravação real no app (F9, 2.1).
5. **Fronteira de prompt injection e policy engine já em F1**: transcrição como dado, ferramentas internas (`tasks`, `lists`, `reminders`) só via propostas com aprovação de uso único, expiração e idempotência; nenhuma ferramenta genérica (2.5, 2.10).
6. **Provedores STT/LLM/embeddings e região decididos** com DPA sem retenção/treino e transferência internacional validada; fila só com referências (F7).
7. **Infra mínima**: TLS em todos os enlaces, Redis autenticado, serviços não expostos, secrets manager, CI com secret scanning e SCA (F8, F10, F15).
8. **Push sem conteúdo sensível** e tokens de dispositivo cifrados/removidos no logout (2.11).
9. **Observabilidade sem PII**: Sentry/OpenTelemetry com scrubbing configurado antes do primeiro dado real (2.9).
