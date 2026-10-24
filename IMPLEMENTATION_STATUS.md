# IMPLEMENTATION_STATUS — Fase F0 (atualizado 2026-10-24)

## Verificado localmente (Node 20.19, pnpm 10.34.6, Docker 26)
| Comando | Resultado |
|---|---|
| pnpm install | ✅ |
| pnpm lint | ✅ 8/8 |
| pnpm typecheck | ✅ 12/12 |
| pnpm test | ✅ (config 5, contracts 5, ai 3, database 4 c/ Postgres real, api 4 e2e, worker 2, mobile 3, ui 59) |
| pnpm build | ✅ 6/6 |
| docker compose (postgres+pgvector, redis c/ senha, RustFS) | ✅ portas só em 127.0.0.1 |
| pnpm db:migrate (0001–0003, com down) | ✅ |
| pnpm smoke (API+worker+BullMQ+S3 reais) | ✅ SMOKE PASSED: upload assinado, checksum, processamento mock, consulta com citação, isolamento entre usuários, exclusão com remoção do objeto S3 |

## Entregue
Monorepo pnpm/turbo; contratos Zod; config validada (NODE_ENV padrão production; HS256 só dev/test); API NestJS (health, JWT, capturas, upload-url, complete com HEAD, delete com S3, memórias, assistente extrativo); worker BullMQ (fila só com IDs, idempotente por captureId, verifica SHA-256/tamanho); migrações com FKs compostas por usuário, consentimento ligado a versão de política, sources/devices/action_requests/deletion_jobs, encryption_key_ref, evidence.source_id, MemoryType com fact/decision; shell Expo pt-BR (tela de health); CI; ADRs 0001–0005; docs/api.

## MEM-004 (F1) — captura de áudio no mobile (A03, branch feat/mem-004)
Verificado localmente: `pnpm lint` ✅ 8/8, `pnpm typecheck` ✅ 12/12, `pnpm test` ✅ (mobile 25 testes: máquina de estados da sessão, limite 60 min, fila de upload com backoff/offline/reinício/401/4xx, cliente da API), `expo export` android+ios ✅, `expo prebuild` ✅ (manifest/Info.plist inspecionados e descartados).
Entregue: tela `Capturar` (expo-audio) com consentimento a terceiros por sessão, indicador contínuo com timer, pausa/retomada/parar, aviso aos 55 min e parada automática aos 60 min, permissões negada/bloqueada (Abrir Ajustes), sem gravação em segundo plano (pausa ao sair do app); fila persistente create → upload-url → PUT → complete. Ver ADR 0008.
**Não testado em iOS/Android reais.** Upload ponta a ponta pelo app não executado (app ainda sem login → fila fica "aguardando login").
- **MEM-006 (F1)**: busca híbrida tenant-scoped em `@memora/database` (`PostgresHybridSearch`): FTS pt-BR (termos em OR, `content_tsv`) + pgvector (cosseno, HNSW), filtro obrigatório por `user_id` e datas nos dois caminhos, fusão RRF (k=60), deduplicação por id/conteúdo, resposta com citações (`source_id`/sessão/segmento) ou `no_evidence` explícito. Migração `0004_hybrid_search`. Testes de vazamento A↔B nos caminhos lexical, vetorial e fusão (integração com Postgres 17 + pgvector 0.8 local). Embeddings injetáveis (`EmbeddingProvider`); nos testes, provedor de hashing apenas para teste. Ainda **não exposta** na API (A04).

## Pendente / não verificado
- MEM-006: integração na API/assistente, provedor real de embeddings e job de indexação (`indexMemory`), limiares calibrados com evals pt-BR, reranking.
- CI do GitHub não executado (repo remoto não criado — aguarda aprovação do usuário).
- App mobile **não testado em iOS/Android** (apenas typecheck/testes unitários); sem login no app; captura de áudio (MEM-004) só validada por testes unitários/build.
- RLS no Postgres não habilitado (isolamento por FKs compostas + filtros no repositório).
- Policy engine; scrubbing de PII em logs; criptografia de push tokens; escolha do provedor de auth (OIDC).
- STT/LLM/embeddings reais (adaptadores conforme docs/ai/adapters-design.md); embeddings não gerados.
- sources/devices/action_requests/deletion_jobs: só tabelas; evidence.source_id não populado.
- Export de dados e exclusão de conta; rate limiting; OpenAPI gerado.
- SSE/KMS no S3 não validado (RustFS local); checksum verificado só no worker.
- s3-init via container falhou (timeout de rede container→container no ambiente); substituído por `pnpm s3:init` no host.
- AWS SDK avisa que exigirá Node ≥22 a partir de 2027.

## MEM-003 — Adaptadores de IA e contratos de extração (branch `feat/mem-003`, não mergeado)

- Funcional (somente mock, validado por testes unitários): interfaces `SttProvider`/`LlmProvider`/`EmbeddingProvider` em `packages/ai`, `createAiProviders(env)` (mock proibido em produção), `MockLlmProvider` e `MockEmbeddingProvider` determinísticos, prompt `extraction` v1 com transcrição delimitada por nonce, `extractStructured` + grounding (descarta itens sem fonte literal, zera pessoas/datas não ditas), `AiError` classificado, `backoffDelayMs`, `BudgetGuard` por job.
- Contratos `extraction.v1` (tarefa/fato/decisão com `source` e `confidence`) em `packages/contracts`.
- Pendente: providers reais; integração no worker (etapas BullMQ, `ai_runs`, embeddings persistidos — exige migração); cotas por usuário em `usage_events`; resolvedor determinístico de datas; dataset/runner de avaliação.

## MEM-007 — Design system e especificação de telas F1 (branch `feat/mem-007`, não mergeado)
- `packages/ui` (@memora/ui): tokens (cores claro/escuro com contraste AA testado, incl. `recording`), tipografia com fontScale, espaçamento, raios, elevação, motion com reduce motion; ThemeProvider; componentes base + `RecordingIndicator` (só com estado real do gravador).
- `docs/design/design-system.md` (movido de `docs/design-system.md`): tokens, regras de a11y e especificação das telas F1 com estados vazio/carregando/erro/offline/sucesso.
- Verificado: `pnpm lint` 8/8, `pnpm typecheck` 12/12, `pnpm test` 12/12 (ui 66).
- Pendente: testes de render/a11y dos componentes, validação VoiceOver/TalkBack em aparelho, integração com `apps/mobile`, textos de consentimento com jurídico.
