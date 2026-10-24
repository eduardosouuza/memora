# ADR 0005 — RustFS como S3 local
Status: aceito (dev). Contexto: imagens MinIO indisponíveis no ambiente. Decisão: RustFS (compatível S3) no compose; bucket criado por `pnpm s3:init` do host (conexão container→container falhou no ambiente de build). Produção: S3 gerenciado com SSE-KMS (não validado).
