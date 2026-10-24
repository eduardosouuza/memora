# API v1 (F0)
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
| GET | /v1/memories | memórias do usuário |
| POST | /v1/assistant/messages | resposta extrativa com citações ou `insufficientEvidence` |

Recursos de outro usuário retornam 404. OpenAPI gerado: pendente.
