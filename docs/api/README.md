# API v1 (F0 + fluxos F1 da conta)
Todas as rotas exceto health exigem `Authorization: Bearer <JWT>`. Erros: `{ error: { code, message } }`. Contratos Zod em `packages/contracts`.

| Método | Rota | Descrição |
|---|---|---|
| GET | /v1/health | status de database/redis/fila/storage (público) |
| GET | /v1/me | usuário do token |
| POST | /v1/captures | `{ source, locale, consentAcknowledged: true, consentPolicyVersion }` → captura + consentimento |
| POST | /v1/captures/:id/upload-url | `{ mime, sizeBytes, checksumSha256 }` → URL PUT assinada (5 min), chave derivada no servidor |
| POST | /v1/captures/:id/complete | `{}` → verifica objeto (HEAD/tamanho), enfileira; 202 |
| GET | /v1/captures/:id | status |
| DELETE | /v1/captures/:id | remove objeto S3 e registros derivados; audita |
| GET | /v1/memories/search?q=... | busca híbrida tenant-scoped (FTS pt-BR + pgvector, RRF) com citações ou `no_evidence` |
| POST | /v1/notes | `{content}` (1–10.000 caracteres) → nota, fonte e memória confirmada; 201 |
| GET | /v1/memories/:id | conteúdo, versão e evidências da memória |
| PATCH | /v1/memories/:id | `{content, version}` → correção; 409 se versão obsoleta; remove tarefas e embeddings derivados |
| DELETE | /v1/memories/:id | remove memória e tarefas; fonte textual órfã também removida; áudio permanece até excluir captura |
| GET | /v1/captures | últimas 100 capturas da conta, incluindo status de processamento |
| POST | /v1/captures/:id/retry | reenvia captura com status failed ao processamento; 202 |
| GET | /v1/tasks | tarefas confirmadas da conta |
| POST | /v1/tasks | `{memoryId, confirmed:true}` → tarefa idempotente por memória; 201 |
| PATCH | /v1/tasks/:id | `{done?, dueAt?: ISO-UTC\|null}`; data futura ou null para cancelar |
| POST | /v1/assistant/messages | resposta extrativa com citações ou `insufficientEvidence` |

Recursos de outro usuário retornam 404. OpenAPI gerado: pendente.

O assistente devolve `memoryId`, `sourceId`, `sessionId`, `excerpt` e timestamps quando disponíveis. Busca lexical extrativa; não há LLM ou embeddings em runtime nesse fluxo. `insufficientEvidence:true` significa que a consulta não recuperou evidências. Conteúdo corrigido pelo usuário e trecho original são apresentados separadamente.

Com `STT_PROVIDER=openai`, upload aceita até 24 MiB e formatos m4a/mp4/wav/webm. AAC bruto e arquivos maiores retornam 400 `stt_audio_limit_or_format`; não há chunking. O worker usa chave apenas no backend. Contratos HTTP testados não equivalem a transcrição real validada.

`dueAt` persiste a intenção do lembrete, não um recibo de entrega. O app pede permissão e agenda notificação local. Não há serviço de push remoto; sincronização entre aparelhos exige reabrir o app conectado. Nenhuma rota aceita proprietário enviado pelo cliente para definir autorização.

## Firebase Authentication

Com `AUTH_PROVIDER=firebase` e `FIREBASE_PROJECT_ID`, enviar um **Firebase ID token** em `Authorization: Bearer ...`. Cadastro, login, recuperação e logout são feitos pelo SDK Firebase no app, não por rotas que recebem senha no NestJS. `/v1/me` verifica a sessão e garante a existência do usuário no banco. O `userId` retornado tem formato `firebase:<projectId>:<uid>`. Claims de projeto, assinatura RS256 e validade são verificados; token de outro projeto, custom token ou token sem assinatura não é aceito. Verificação de revogação antecipada ainda não implementada.

Configuração e teste manual: [runbook Firebase](../runbooks/firebase-auth.md).
