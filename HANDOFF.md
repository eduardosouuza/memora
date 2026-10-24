# HANDOFF — Memora (atualizado 2026-10-24 00:40 BRT)

## Time
- A00 Orquestrador: Nori (Grok Bot). Agentes A01–A12 criados no Grok Bot conforme MEMORA_GROK_TEAM.md.
- Repo: github.com/eduardosouuza/memora (privado). Regra: agentes não fazem push; A00 publica e faz merge após CI verde (autorizado pelo PO até revogação).
- Worktrees locais: /workspace/memora (main), /workspace/memora-a0X por agente.

## Feito
- F0 completa (commit 03f80df): monorepo pnpm/Turborepo, NestJS API (health, JWT, capturas com URL assinada, exclusão com S3 + derivados + auditoria), worker BullMQ (só IDs, idempotente, SHA-256), Postgres+pgvector migrações 0001–0003, Redis com senha, S3 local RustFS, Expo shell pt-BR, CI GitHub Actions, ADRs 0001–0005. lint/typecheck/test/build/smoke passaram.
- Docs: personas e jornadas (A01), threat model + checklist LGPD (A09), design de adaptadores de IA (A05), ADR 0006 decisões provisórias de produto.
- PR #1 MERGED — busca híbrida FTS+pgvector, RRF, citações, isolamento por usuário (A06), migração 0004.
- PR #2 MERGED — adaptadores STT/LLM/embeddings mock + contratos Zod de extração (A05).
- PR #3 ABERTO — captura de áudio no app, consentimento por sessão, pausa/retomada, limite 60 min, fila de upload (A03). Conflito resolvido; aguarda CI/merge.
- PR #4 ABERTO — design system F1 + tokens/RecordingIndicator em @memora/ui (A02).
- PR #5 ABERTO — roteiro de testes com usuários F1 + termo LGPD rascunho (A01).

## Em andamento
- A04 MEM-005: rate limit, OpenAPI, tarefas/lembretes, Idempotency-Key em POST /captures, ligar busca do A06 na API e preencher memory_evidence.source_id.
- A02: testes de render/acessibilidade dos componentes.

## Decisões provisórias (ADR 0006, PO pode revisar)
18+ na F1; aviso a terceiros em toda sessão; áudio retido 30 dias; expurgo de backup até 35 dias; 60 min/sessão e 200 MB/upload; fila offline básica na F1; exportação JSON+zip; voz para perguntar na F2; STT pt-BR e en.

## Falta / bloqueadores conhecidos
- Escolher provedor de login (Supabase Auth ou outro OIDC) + login no app (o upload do app fica "aguardando login").
- Provedores reais de STT/LLM/embeddings (DPA sem treino/retenção, região) + job indexMemory.
- Motor de políticas e fronteira anti-prompt-injection antes do 1º LLM real (A07 + A09).
- RLS no Postgres; criptografia S3 (SSE/KMS); scrubbing de PII em logs/Sentry/OTel; push tokens cifrados.
- Exportação e exclusão de conta; deletion_jobs com SLA; tabelas novas (sources, devices, action_requests) ainda não usadas.
- Gravação em background e interrupções (ligação/Siri) não tratadas; nada testado em aparelho real (precisa dev build/EAS).
- Revisão jurídica do termo de consentimento e LGPD; PO validar ADR 0006.
- Agentes ainda não acionados: A07 (ações), A08 (revisar schema/RLS), A10 (matriz de testes), A11 (deploy/observabilidade), A12 (docs/OpenAPI).

## Próximos passos sugeridos
1. Merge dos PRs #3, #4, #5 e do PR do A04.
2. PO escolhe provedor de auth; A04+A03 implementam login ponta a ponta.
3. A08 RLS + revisão de schema; A09 revisa PR #3 e termo.
4. A05 provedor real de STT/LLM com DPA; A07 motor de políticas; A10 matriz de testes; A11 staging + observabilidade sem PII.
5. Dev build em iPhone e Android reais e primeiro ciclo de testes com usuários (roteiro do A01).

## Como retomar
Diga ao Nori: "leia HANDOFF.md e continue". Ele relê este arquivo, IMPLEMENTATION_STATUS.md e os PRs abertos.
