# Memora 🧠

**Viva o momento. Lembre do que importa.**

Memora é um projeto de assistente pessoal de IA para **iOS e Android**, que transforma informações que você decide compartilhar — conversas gravadas com autorização, notas, imagens, documentos e eventos — em uma memória pessoal pesquisável, sugestões úteis e ações sob seu controle.

> **Status atual:** F0 implementada e fluxos F1 da conta conectados no código: notas com criar/listar/abrir/corrigir/excluir, fontes, assistente extrativo, tarefas confirmadas e lembretes locais. Captura nativa tem consentimento e fila persistente. Há adaptador STT OpenAI com timestamps, dependente de chave no backend; sem LLM ou embeddings reais no fluxo. Firebase Auth está implementado; a migração solicitada para Firestore aguarda login no CLI e identificação do banco. A persistência executável desta entrega continua em PostgreSQL. **Serviços externos e fluxo em iPhone/Android reais ainda não validados nesta etapa.** Veja [`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md) e o [roteiro F1](docs/runbooks/validacao-f1-conta.md).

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

Mobile: execute a partir da raiz com `corepack pnpm mobile:start` ou `corepack pnpm mobile:clear` para limpar o cache. Os atalhos apontam explicitamente para `apps/mobile` e também funcionam com `npm run mobile:clear`. Para usar o Expo diretamente na raiz, execute `npx expo start apps/mobile --clear`. Antes, pare o Metro antigo com Ctrl+C e escaneie o novo QR code. `npx expo start --clear` sem o diretório inicia a raiz do monorepo e causa `Unable to resolve ../../App`; a entrada correta do app é `expo-router/entry`. O aviso npm sobre `node-linker` é separado desse erro: essa configuração é usada pelo pnpm. **Não validado em dispositivo** nesta iteração.

Nunca commitar chaves reais. Segredos ficam apenas no backend/worker, nunca no app mobile. `AUTH_DEV_HS256_SECRET` só é aceito com `NODE_ENV=development|test`.

## Roadmap

Backend com Firebase: após compilar, execute `corepack pnpm firebase:check` para conferir a configuração local, `corepack pnpm api:start` para iniciar a API com `.env` e `corepack pnpm worker:start` para o worker. Com a API ativa, `corepack pnpm firebase:check --online` verifica healthcheck e acesso às chaves Google. O login real é validado pela tela de conta do app.

Configuração do Firebase Authentication: [passo a passo](docs/runbooks/firebase-auth.md). O app tem a tela **Ajustes → Entrar ou criar conta**, recuperação de senha, logout e verificação de conexão autenticada com a API. Use `apps/mobile/.env.example` para a configuração pública do app e `.env.example` da raiz para o backend. A sessão fica em memória nesta versão; não há persistência de tokens entre reinícios. Áudios são vinculados à conta de origem e não são enviados ao trocar de usuário. A API e o storage precisam estar disponíveis para completar o envio.

1. **F0 — Fundação** (atual)
2. **F1 — Núcleo:** captura, transcrição real, memória, chat com fontes, tarefas e lembretes.
3. **F2 — Multimodal**, **F3 — Assistente ativo**, **F4 — Avançado**, **F5 — Escala.**

## Licença

**A definir.** Nenhuma licença open source é concedida. Escolher e adicionar `LICENSE` antes da distribuição pública.
