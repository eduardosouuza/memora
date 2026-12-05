## Atualização 2026-10-27 (sessão Kilo)
- **Firebase CLI**: login concluído (eduardosouzaa023@gmail.com). Projeto `memora-cfd58` acessível. Firestore `(default)` criado (Standard, nam5).
- **Lint corrigido**: `packages/ai/src/stt.ts` — regex com caracteres de controle substituído por checagem por code points (regra `no-control-regex`). Lint 8/8 ✅, typecheck 12/12 ✅.
- **Regras Firestore**: criados `firestore.rules`, `firestore.indexes.json` e ADR 0016.
- **Busca híbrida na API**: endpoint `GET /v1/memories/search` já existia (usa PostgresHybridSearch). docs/api/README.md atualizado. API tests: 22 passed ✅.
- **Bloqueios pendentes**: Docker Desktop não inicia (WSL2 instalado mas daemon não sobe); habilitar provedores Google/telefone no Firebase Auth (manual no console); validar login real no app.

## Firebase como backend — preparação solicitada — 2026-10-26
- Usuário solicitou Firestore como banco e Authentication com e-mail/senha, Google e telefone no projeto existente. Essa solicitação substitui a decisão anterior de não usar Firestore; adaptação do código ainda pendente.
- Instaladas 13 habilidades oficiais de `firebase/agent-skills` em `.agents/skills` com `skills-lock.json`. Adicionado servidor global Firebase MCP pelo comando `codex mcp add firebase -- npx -y firebase-tools@latest mcp`.
- Node 24.15.0 disponível. CLI informa ausência de contas autorizadas; fluxo oficial de login iniciado. O MCP ainda precisa ser carregado após reiniciar o Codex, conforme instrução explícita das habilidades instaladas.
- Nenhum banco Firestore criado, nenhuma regra publicada e nenhum provedor novo habilitado nesta etapa. App Web existente e configuração local preservados. Próximo passo: concluir login Google, reiniciar o Codex, inspecionar edição/região do Firestore e implementar/validar a persistência e os novos métodos de login.

## Continuação da conexão Firebase/backend — 2026-10-26
- Configuração pública recebida e aplicada em `apps/mobile/.env` (ignorado pelo Git); CORS local configurado no backend. Diagnóstico local aprovado: ambos usam o mesmo projeto. Diagnóstico online confirmou acesso às chaves Google; healthcheck da API local indisponível. Pendentes: confirmar E-mail/senha habilitado no console, reiniciar Metro, subir infraestrutura/API e validar login real. Não foi adicionado Analytics. Esta atualização resolve a ausência de configuração registrada nas entradas anteriores.
- Atualização após recebimento do projectId: `.env` local configurado com `AUTH_PROVIDER=firebase`, `FIREBASE_PROJECT_ID=memora-cfd58` e segredo HS256 de desenvolvimento desativado. Diagnóstico confirma configuração válida do backend. Configuração pública do app ainda pendente; login real não validado. Esta atualização substitui o bloqueio de projectId/backend dev descrito abaixo.
- Adicionados `firebase:check`, `api:start` e `worker:start` na raiz. Serviços carregam `.env` explicitamente; diagnóstico compara projetos backend/mobile, indica configuração ausente sem exibir valores e oferece `--online` para chaves Google e healthcheck com timeout. Não autentica nem cria contas.
- Expandido E2E Firebase com assinatura RSA local: captura → upload em memória → processamento mock → memórias → consulta com fonte → exclusão do objeto e derivados; outra conta não acessa, processa, consulta nem exclui os dados da primeira.
- Validados: 20 testes API aprovados (Vitest fora do sandbox após bloqueio de leitura), lint e typecheck API aprovados, build recursivo de 6 pacotes aprovado, sintaxe do script aprovada. `firebase:check` executado e retornou código 1 corretamente para configuração ausente.
- Bloqueios reais: `.env` da raiz ainda usa autenticação de desenvolvimento; `apps/mobile/.env` ausente; projectId e configuração pública Firebase não fornecidos nesta etapa. Docker daemon indisponível também fora do sandbox. Sem login Firebase real, Postgres/Redis/S3 ou testes em aparelhos nesta etapa. Verificação `--online` pendente de configuração e serviços ativos.

## Firebase Authentication — implementação e testes locais — 2026-10-25
- Entregue no código: Firebase JS SDK 13.1.0 no Expo; tela `account` com cadastro/login e-mail/senha, recuperação, logout e verificação autenticada `GET /v1/me`; acesso por Ajustes. Configuração ausente mantém demonstração acessível. Mensagens pt-BR e estados de envio/erro.
- API: `AUTH_PROVIDER=firebase`, projeto obrigatório, issuer/audience/chaves públicas Google fixos; validação RS256/exp/iat/auth_time/sub via jose. Usuário interno `firebase:<projectId>:<uid>` impede colisão com usuários OIDC/dev. Backend rejeita Firebase misturado com segredo HS256. CORS configurável por origens explícitas; nenhuma migração de banco necessária.
- Fila: gravação nova exige login, dono fixado no consentimento, tokens renovados pelo Firebase SDK por chamada, verificação de conta entre etapas. Logout/troca de usuário interrompe envio; refresh atrasado não reutiliza token. Áudios antigos sem dono ficam preservados e bloqueados para envio automático. A fila aguarda mudança de sessão após falha de autenticação, sem polling contínuo.
- Sessão somente em memória nesta versão: novo login após reiniciar o processo. Persistência segura de sessão e revogação antecipada no servidor pendentes. Nenhuma senha/token em AsyncStorage; sem chaves privadas no app. Memórias/assistente da interface continuam demonstrativos; STT/LLM permanecem mock.
- Validados: lint e typecheck recursivos (8 pacotes), build recursivo (6 pacotes); **40 testes mobile + 7 config + 19 API = 66 testes aprovados**, incluindo tokens RSA com chaves locais, Firebase → API, isolamento entre contas e logout durante upload. Exportação Expo web/iOS/Android em `apps/mobile/dist-firebase` concluída (939/1375/1369 módulos). Hermes e testes executados fora do sandbox após bloqueios de permissão; instalação Firebase precisou de repetição após EPERM do Windows.
- **Ainda não ativado/validado com Firebase real:** falta a configuração pública do projeto e habilitação de E-mail/senha. Não foram criadas contas nem enviados e-mails reais. Docker indisponível; `wsl --status` confirma WSL não instalado. PostgreSQL/Redis/S3 e upload real não foram executados nesta iteração. Sem teste em aparelho ou inspeção visual.
- Configuração reproduzível: `apps/mobile/.env.example`, `.env.example`, `docs/runbooks/firebase-auth.md`; decisões em `docs/adr/0014-firebase-auth.md`.

## Correção preventiva de navegação na captura — 2026-10-25
- Removido `Stack.Screen` de `capture.tsx` e `capture.web.tsx`; opções da rota centralizadas no `_layout.tsx`, com cabeçalho oculto e gesto de fechamento desativado. Evita reaplicar opções via `navigation.setOptions` a cada atualização do gravador. Voltar pelo botão continua disponível quando a sessão está inativa; `usePreventRemove` preservado durante captura/salvamento.
- Diagnóstico ainda provisório: usuário enviou localização e call stack, sem a mensagem principal do erro. O código instalado de Expo Router confirma efeito dependente da identidade de `options`; erro não reproduzido em aparelho.
- Lint e typecheck mobile aprovados. Validar no aparelho após recarregar o app; nenhuma mudança na máquina de estados ou processamento de áudio.

## Refinamento da tela Gravar conforme Stitch — 2026-10-25
- Conferidos novamente HTML e screenshot da tela `6a4ee6b9b84849fd8237633338dcec81` (Gravação Ativa com Consentimento), projeto `13928994527518256366`.
- `CapturePanel.tsx`: marca vetorial, título Gravar, avatar com alvo de 44 px, fundo em degradê no painel de áudio, cronômetro de 30 px, 18 barras com medição real, transcrição com hierarquia de tons e ícone sólido no botão Concluir. `capture.tsx` fornece o nível real em dB quando disponível.
- Consentimento, pausa/retomada, descarte confirmado e fila preservados. Prévia web permanece inativa. Transcrição real, lossless e criptografia específica do app não são anunciados como implementados.
- Lint e typecheck mobile aprovados; 35 testes aprovados fora do sandbox; exportação Expo web concluída em `apps/mobile/dist-capture-stitch` (924 módulos). Sem inspeção visual local nesta iteração (Computer Use indisponível na tentativa anterior), sem teste em dispositivo real.

## Início com visual do Stitch — 2026-10-25
- `apps/mobile/app/(tabs)/today.tsx` adaptado à tela Início do Memora AI Life Assistant: cabeçalho fixo, atalhos horizontais, resumo diário compacto, revisão de tarefa com fonte, tarefas com checkbox e memórias recentes com favoritos.
- Navegação para captura, biblioteca, assistente, ajustes e fontes preservada. Tarefas/favoritos compartilham o estado de demonstração; estados vazios disponíveis sem demo. Tema claro/escuro respeitado. Dados ilustrativos identificados; sem alegações de IA ou sincronização real.
- Validados lint, typecheck, 35 testes mobile e exportação Expo web (924 módulos, `dist-stitch-home`). Testes exigiram execução fora do sandbox após bloqueio de acesso à configuração.
- Inspeção visual bloqueada por Computer Use sem apps/browsers e native pipe indisponível. Não testado em dispositivos. Referência e decisões em `docs/adr/0013-inicio-stitch.md`.

## Capturar com visual do Stitch — 2026-10-25
- Implementado `CapturePanel` compartilhado entre `capture.tsx` e `capture.web.tsx`, baseado na tela Gravação Ativa com Consentimento do projeto Memora AI Life Assistant: cabeçalho, consentimento, cronômetro, ondas, transcrição, marcadores e controles escuros.
- Captura nativa mantém consentimento e fila; ondas consomem medição real; descarte pede confirmação; marcadores temporários explicitamente limitados à sessão. Transcrição real e criptografia específica do app não são anunciadas como disponíveis. Web mostra o layout em repouso, sem fingir gravação.
- Lint e typecheck mobile aprovados; 35 testes existentes aprovados. Sem testes em aparelhos. Inspeção visual no Chrome bloqueada: Computer Use não conseguiu determinar a URL com segurança. Ver ADR 0012.

## Paleta do Memora AI Life Assistant (Stitch) — 2026-10-25
- Aplicadas em `packages/ui/src/tokens/colors.ts` as cores do DESIGN.md Obsidian Intelligence do projeto Stitch `13928994527518256366`: preto, branco e cinza no tema escuro, com estados semânticos e adaptação neutra local do tema claro.
- Barra de status em `apps/mobile/app/_layout.tsx` usa luminância do fundo para manter ícones legíveis. Layout, tipografia e preferência de aparência preservados; referência escura disponível em Ajustes → Escuro.
- Verificado: lint e typecheck de `@memora/ui` e `mobile`; 66 testes de UI aprovados, incluindo contraste; exportação Expo web concluída em `apps/mobile/dist-palette` (923 módulos). Vitest executado fora do sandbox após bloqueio de acesso à configuração.
- Inspeção visual em navegador e testes em dispositivos iOS/Android não executados nesta alteração.

## Correção do comando Expo na raiz — 2026-10-24
- `mobile:start` e `mobile:clear` chamam o CLI local com `apps/mobile` explícito, sem depender de um segundo executável pnpm no PATH. README atualizado com comandos PowerShell e diagnóstico de `Unable to resolve ../../App`.
- Verificado: `corepack pnpm mobile:clear --help` encaminha `start apps/mobile --clear`; exportação iOS em `apps/mobile` concluída com 1.359 módulos e bundle Hermes de 3,2 MB via `node ../../node_modules/expo/bin/cli export --platform ios --output-dir dist`.
- A primeira exportação foi bloqueada pelo sandbox ao executar Hermes; repetição fora do sandbox aprovada. Sem teste em aparelho. Lint/testes/typecheck não repetidos: alteração limitada aos atalhos de execução e documentação.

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

## Execução no Windows — 2026-10-24
- Node 24.15.0, pnpm 10.34.6: build concluído (6/6); dependências restauradas com install --frozen-lockfile.
- .env local criado com credenciais aleatórias, ignorado pelo Git.
- Infraestrutura bloqueada: Docker Desktop informa WSL não instalado; wsl --install e --install --no-distribution --no-launch encerraram com código 1. API, worker, migrações e smoke não executados nesta sessão.

- Expo/Metro iniciado em http://localhost:8081 (localhost, CI sem recarga automática); /status confirmou packager-status:running. Sem validação em aparelho. Expo atualizou automaticamente apps/mobile/tsconfig.json.

## Correção da prévia web — 2026-10-24
- Adicionadas dependências react-native-web, react-dom e @expo/metro-runtime em apps/mobile/package.json e pnpm-lock.yaml, conforme suporte web do Expo.
- Reiniciado Metro; a URL entry.bundle?platform=web passou de HTTP 500 (react-native-web ausente) para HTTP 200, Content-Type application/javascript.
- Mobile: lint e typecheck aprovados; 25 testes aprovados (Vitest executado fora do sandbox após bloqueio de leitura).
- Renderização visual não verificada: nenhum navegador conectado disponível. Captura/arquivos na web e dispositivos físicos não validados.
- Docker Desktop aberto, porém docker info e compose ps ainda falham com Docker Desktop is unable to start; backend continua indisponível.


## Redesign inspirado no Toki — 2026-10-24
- Início redesenhado: composição responsiva, marca geométrica própria, tipografia ampla, fundo off-white, verde discreto, cartões e botões arredondados. Modo escuro automático; fonte do sistema e sem assets remotos.
- Ação principal leva à captura; “Como funciona” expande instruções. Exemplo de nota explicitamente ilustrativo. Status real da API e retry preservados no rodapé.
- Captura nativa recebeu a mesma linguagem visual, mantendo máquina de estados, consentimento, permissões, pausa/parada e fila. Variante web explica que gravação/persistência não estão disponíveis no navegador, com retorno ao Início.
- Tokens de @memora/ui integrados ao mobile; dependência workspace e lockfile atualizados. Decisão: docs/adr/0009-direcao-visual-memora.md.
- Validação real: `corepack pnpm -r lint` e `corepack pnpm -r typecheck` aprovados em 8 pacotes; `corepack pnpm -r --if-present build` aprovado em 6 pacotes; 66 testes UI e 25 testes mobile aprovados.
- `node ../../node_modules/expo/bin/cli export --platform all --output-dir dist` (em apps/mobile) aprovado: bundles web, iOS e Android/Hermes. Testes e Hermes exigiram execução fora do sandbox por acesso negado.
- Os wrappers `pnpm lint/typecheck` via Turbo não localizaram o binário pnpm neste Windows; validação equivalente executada diretamente com Corepack recursivo. `pnpm --filter mobile exec expo` não resolveu o CLI, executado pelo caminho local acima.
- Metro reiniciado em http://localhost:8081; bundle web respondeu HTTP 200 (4.709.121 bytes) contendo os novos textos. Sem erros no log stderr após a requisição.
- Pendente: inspeção visual e cliques em navegador (inventário sem browsers conectados), testes de acessibilidade e em dispositivos físicos. Exportação não equivale a teste nativo; backend, login e integração real de IA continuam com as limitações anteriores.

## Fluxo mobile moderno — 2026-10-24
- Entregue: onboarding em três passos; navegação inferior com Início, Memórias, Capturar, Assistente e Tarefas; Ajustes e Privacidade em stack; captura protegida contra saída enquanto ativa.
- Entregue: modo demonstração explícito, com exemplos estáticos separados de áudio/conta; biblioteca com busca lexical, filtros, favoritos e detalhe com fonte; Assistente local que só responde com citações existentes; Tarefas com concluir/reabrir e memória de origem; tema Sistema/Claro/Escuro persistido localmente.
- Entregue: ícones vetoriais com `react-native-svg`, safe areas, alvos de toque, `fontScale`, estados vazios e aviso de dados ilustrativos. `react-native-svg@15.16.0` instalado conforme Expo SDK.
- Validado: `corepack pnpm --filter mobile typecheck` ✅; lint ✅; testes mobile **31** ✅ (4 arquivos); testes `@memora/ui` **66** ✅; `node ../../node_modules/expo/bin/cli export --platform all --output-dir dist-flow` ✅ com bundles web (16 rotas), iOS e Android.
- Não declarado como funcional: login/OIDC, memórias da conta, busca no Postgres/pgvector pelo app, STT/LLM reais, notificações, lembretes remotos, exportação/exclusão de conta, teste em aparelho, VoiceOver/TalkBack e visual QA com navegador conectado. Ver ADR 0010.
- Ajuste de navegação: CTA “Continuar” e indicadores do onboarding passaram para um rodapé fixo, mantendo o conteúdo rolável em telas pequenas. Typecheck, lint e 31 testes mobile repetidos com sucesso.
- Correção de execução: adicionados `pnpm mobile:start` e `pnpm mobile:clear` para iniciar o Expo no workspace `apps/mobile`. `npx expo start` na raiz causa o erro “Unable to resolve ../../App” porque a raiz do monorepo não é um projeto Expo.

## Captura em segundo plano - 2026-10-24
- Configurado `expo-audio` com `enableBackgroundRecording: true` e `allowsBackgroundRecording: true` para permitir que uma sessao iniciada com consentimento continue com o app minimizado ou a tela bloqueada.
- Removida a pausa automatica ao mudar de `AppState`; os indicadores nativos do iOS/Android permanecem a fonte de verdade durante a sessao. No Android, o foreground service exibe notificacao persistente com a acao de parada.
- Removido o bloqueio de `FOREGROUND_SERVICE_MICROPHONE` no manifesto Android, necessario para o servico de microfone.
- Consentimento atualizado para explicar captura em segundo plano e interrupcao pelo sistema. Force-close no iOS nao e contornado; retomada exige abrir o app novamente.
- Verificado: typecheck mobile aprovado; lint mobile aprovado. Teste mobile bloqueado pelo sandbox ao resolver `vitest.config.ts` (erro de acesso ao diretorio do ambiente); ainda nao testado em aparelho iOS/Android real.
- Plano de execução separado em `docs/adr/0011-plano-captura-continuada-background.md`, com fatias F1–F6, critérios de aceite e limites de plataforma.

- Janela de captura: configuracao persistida de inicio/fim (padrao 08:00-20:00), virada de meia-noite e encerramento automatico ao sair da janela; limite fixo de 60 minutos removido. Dias da semana e proximo horario ficam para o proximo incremento.

# Estado consolidado — 2026-10-28

As entradas abaixo são históricas; quando divergirem deste bloco, vale o
estado consolidado e as ADRs mais recentes.

## Decisão ativa

O backend de dados continua em PostgreSQL + pgvector, conforme
`MEMORA_PROJECT.md` e ADR 0016. Os arquivos `firestore.rules` e
`firestore.indexes.json` são preparatórios e não representam uma integração
Firestore ativa.

## Execução deste ciclo

- Plano registrado em `docs/adr/0017-execucao-f1-real.md`.
- Kilo revisou a decisão e confirmou os bloqueios: Docker/WSL, credenciais
  Firebase, provedores reais de IA, aparelhos físicos e CI remoto.
- O código local já cobre os fluxos de conta, notas, memórias, upload,
  tarefas, citações e lembretes locais; a validação externa continua aberta.
- A sessão Firebase nativa agora usa `getReactNativePersistence` com
  AsyncStorage; typecheck, lint, 48 testes mobile e exportação Expo
  web/Android/iOS passaram.
- Build/typecheck/lint e testes locais passaram. Docker Desktop foi iniciado,
  as migrações `0001`–`0005` foram aplicadas, o bucket local foi criado e o
  smoke real API + worker + Postgres + Redis + RustFS passou.

## Próximo aceite verificável

Validar login Firebase real e o fluxo captura → upload → transcrição →
memória com evidência em Android e iOS. O smoke local usa JWT de teste e STT
mock; isso não substitui credenciais reais nem aparelhos físicos.
## Estado consolidado — 2026-10-28

As entradas abaixo são históricas; quando divergirem deste bloco, valem as
ADRs mais recentes e os resultados verificáveis deste ciclo.

- PostgreSQL + pgvector continua sendo a fonte canônica; Firestore é apenas
  preparatório e não é usado pelo backend runtime.
- Docker Desktop foi iniciado; migrações `0001`–`0005` foram aplicadas, o
  bucket RustFS foi criado e o smoke API + worker + Postgres + Redis + RustFS
  passou com JWT de teste e STT mock.
- `firebase:check --online` passou: projeto backend/mobile coincide, chaves
  públicas Google estão acessíveis e a API está saudável em modo Firebase.
- A sessão nativa Firebase usa `getReactNativePersistence` com AsyncStorage;
  typecheck, lint, 48 testes mobile e exportação Expo web/Android/iOS passaram.
- Ainda pendem login com conta real, STT/LLM/embeddings reais e validação em
  aparelhos físicos.



  O login Google foi adicionado e o bundle atualizado já contém o botão.

  Implementação:

  - Web: popup Firebase.
  - Android/iOS: OAuth via expo-auth-session.
  - Token Google convertido em credencial Firebase.
  - Nenhum segredo no app.
  - Typecheck, lint, 48 testes mobile e bundle web passaram.
  - Bundle local confirmado com o texto “Continuar com Google”.

  Agora, no Firebase:

  1. Preencha o nome público como Memora.
  2. Confirme o e-mail de suporte.
  3. Salve o provedor Google.
  4. Em Authentication → Settings → Authorized domains, adicione localhost.
  5. Atualize http://localhost:8081/account.