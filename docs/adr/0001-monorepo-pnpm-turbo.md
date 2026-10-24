# ADR 0001 — Monorepo pnpm + Turborepo
Status: aceito (F0). Contexto: app mobile, API, worker e pacotes compartilhados (contracts Zod). Decisão: pnpm workspaces + turbo; `node-linker=hoisted` por compatibilidade com Expo/Metro. Consequência: dependências fantasmas possíveis; mitigado com lint/typecheck por pacote.
