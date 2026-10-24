# ADR 0004 — Processamento mock na F0
Status: aceito (F0). Decisão: STT mock interpreta os bytes enviados como texto UTF-8; extrator mock gera memórias com evidência. O worker verifica SHA-256 e tamanho contra `media_assets` antes de processar. A fila carrega apenas IDs. Interfaces seguem docs/ai/adapters-design.md para trocar por provedores reais.
