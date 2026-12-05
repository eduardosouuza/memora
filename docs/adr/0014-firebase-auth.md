# 0014 — Firebase Authentication com API e dados existentes

Data: 2026-10-25. Escopo: autenticação F1, sem migração de banco.

## Decisão

Firebase JS SDK no Expo para cadastro, login por e-mail/senha, recuperação de senha e logout. NestJS, PostgreSQL/pgvector, Redis/BullMQ e S3 continuam como backend. Não usar Firestore nem migrar áudios para Firebase Storage nesta entrega.

No servidor, `AUTH_PROVIDER=firebase` fixa issuer, audience e endpoint público de chaves Google. `jose` valida RS256, assinatura, expiração, emissão, `auth_time` e UID; nenhuma chamada usa `userId` vindo do corpo. O identificador no banco é `firebase:<projectId>:<uid>`, impedindo colisão com subjects de desenvolvimento/OIDC. Colunas de usuário já são TEXT; não há alteração de schema. Tokens sem assinatura do emulador e custom tokens não são aceitos.

Verificação local de JWT não consulta revogação/desativação de conta em cada requisição. Um ID token emitido pode continuar válido até expirar. Não anunciar logout como revogação remota imediata; uma política de revogação de servidor é incremento separado.

## Sessão e gravações

No mobile nativo, `getReactNativePersistence` usa o adaptador oficial do
Firebase sobre AsyncStorage; na web, o Firebase escolhe a persistência do
navegador. Firebase renova o ID token durante a sessão e a aplicação não
grava senha nem manipula tokens diretamente. A restauração precisa ser
confirmada em aparelho físico e uma sessão revogada deve ser revalidada no
servidor quando a política de revogação for ativada.

O login é exigido antes de uma nova gravação. O UID é capturado ao confirmar consentimento e salvo como `ownerId` na fila local. A fila só processa itens do usuário atual, revalida identidade entre etapas e obtém credencial vinculada ao dono para cada chamada. Um refresh concluído depois de logout é descartado. Áudios antigos sem dono permanecem no aparelho e não são atribuídos automaticamente. Sua recuperação/migração precisa de um fluxo explícito futuro.

Telas de memórias e assistente continuam demonstrativas. Login não transforma exemplos em dados reais nem ativa STT/LLM. A captura continua exigindo consentimento.

## Referências consultadas

- https://docs.expo.dev/guides/using-firebase/
- https://firebase.google.com/docs/auth/admin/verify-id-tokens
- https://firebase.google.com/docs/reference/js/auth

## Validação

Testes de assinatura RSA com chaves de teste locais, claims inválidos, token sem assinatura, configuração de projeto, sessão/logout concorrente e isolamento da fila. Testes não equivalem a login contra um projeto Firebase real. Resultados e bloqueios operacionais em IMPLEMENTATION_STATUS.md.
