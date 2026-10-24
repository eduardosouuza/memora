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

## Pendente / não verificado
- CI do GitHub não executado (repo remoto não criado — aguarda aprovação do usuário).
- App mobile **não testado em iOS/Android** (apenas typecheck/testes unitários); sem login nem captura de áudio no app.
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

## MEM-007b — Testes de UI e ADR 0006 no design system (branch `feat/mem-007-ui-tests`, base `feat/mem-007`, não mergeado)
- `@memora/ui`: 26 testes de renderização/a11y (jest-expo 58 + @testing-library/react-native 14) além dos 66 de tokens (vitest). devDeps alinhadas ao app (react 19.3.0, react-native 0.88.0, expo ~58) para evitar React duplicado.
- Correções de a11y encontradas pelos testes: alerta do Toast movido para elemento acessível; Toast aparece sem animação com reduce motion; ConfirmDialog anuncia título/descrição ao abrir.
- `docs/design/design-system.md` reflete o ADR 0006 (aviso a terceiros em toda sessão, "fonte excluída", fila offline básica F1, voz só F2, demais itens).
- Verificado: `pnpm lint` 8/8, `pnpm typecheck` 12/12, `pnpm test` 12/12.
- Pendente: validação com VoiceOver/TalkBack em aparelho real; integração com `apps/mobile`.
