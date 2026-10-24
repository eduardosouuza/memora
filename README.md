# Memora 🧠

**Viva o momento. Lembre do que importa.**

Memora é um projeto de assistente pessoal de IA para **iOS e Android**, que transforma informações que você decide compartilhar — conversas gravadas com autorização, notas, imagens, documentos e eventos — em uma memória pessoal pesquisável, sugestões úteis e ações sob seu controle.

> **Status atual:** Fase **F0 (fundação)** implementada no backend com processamento **mock** (sem STT/LLM reais). O app mobile é apenas um shell (tela inicial + status da API), **não testado em iPhone/Android reais**. Veja [`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md) para o que foi de fato executado.

**Não é** um gravador oculto, uma ferramenta de vigilância ou uma solução garantida para gravar chamadas e aplicativos de terceiros.

## Documentação

| Arquivo | Finalidade |
|---|---|
| [`MEMORA_PROJECT.md`](./MEMORA_PROJECT.md) | especificação integral, arquitetura, banco, API, segurança, roadmap |
| [`AGENTS.md`](./AGENTS.md) | instruções obrigatórias para agentes de programação |
| [`MEMORA_GROK_TEAM.md`](./MEMORA_GROK_TEAM.md) | papéis e prompts da equipe lógica de agentes |
| [`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md) | status real de implementação e testes |
| [`docs/adr/`](./docs/adr) | decisões de arquitetura |
| [`docs/api/README.md`](./docs/api/README.md) | rotas da API v1 implementadas |
| [`docs/security/threat-model.md`](./docs/security/threat-model.md) | modelo de ameaças (A09) |

## Stack

| Camada | Tecnologias |
|---|---|
| Mobile | Expo SDK 58, Expo Router, React Native 0.88, TypeScript |
| API | Node.js 20, NestJS 11, Zod |
| Jobs | BullMQ + Redis |
| Dados | PostgreSQL 17 + pgvector, migrações SQL versionadas |
| Storage | S3 compatível (RustFS no ambiente local) |
| IA | adaptadores substituíveis — apenas **mock** na F0 |
| Monorepo | pnpm 10 + Turborepo |
| Testes | Vitest + Supertest |

## Estrutura

```text
apps/mobile/          # Expo / React Native (shell F0)
services/api/         # NestJS (auth JWT, captures, memories, assistant)
services/worker/      # worker BullMQ (pipeline mock)
packages/contracts/   # schemas Zod compartilhados
packages/config/      # validação de env
packages/database/    # migrações SQL, migrador, repositórios
packages/ai/          # STT/extração mock + pipeline
packages/ui/          # design tokens/componentes (A02)
infrastructure/       # docker-compose local
scripts/smoke.mjs     # smoke test ponta a ponta contra a stack local
```

## Como rodar (validado em Linux, Node 20.19, pnpm 10, Docker 26)

```bash
corepack enable                # ou instale pnpm 10
pnpm install
cp .env.example .env           # preencha senhas locais e AUTH_DEV_HS256_SECRET (openssl rand -hex 32)
docker compose --env-file .env -f infrastructure/docker-compose.yml up -d
pnpm build
set -a; . ./.env; set +a
pnpm db:migrate
node services/api/dist/main.js      # API em :3000
node services/worker/dist/main.js   # worker
node scripts/smoke.mjs              # fluxo ponta a ponta
```

Qualidade: `pnpm lint`, `pnpm typecheck`, `pnpm test` (testes de integração com Postgres rodam quando `DATABASE_URL` está definido).

Mobile: `pnpm --filter mobile start` (abre o Expo; **não validado em dispositivo** nesta iteração).

Nunca commitar chaves reais. Segredos ficam apenas no backend/worker, nunca no app mobile. `AUTH_DEV_HS256_SECRET` só é aceito com `NODE_ENV=development|test`.

## Roadmap

1. **F0 — Fundação** (atual)
2. **F1 — Núcleo:** captura, transcrição real, memória, chat com fontes, tarefas e lembretes.
3. **F2 — Multimodal**, **F3 — Assistente ativo**, **F4 — Avançado**, **F5 — Escala.**

## Licença

**A definir.** Nenhuma licença open source é concedida. Escolher e adicionar `LICENSE` antes da distribuição pública.
