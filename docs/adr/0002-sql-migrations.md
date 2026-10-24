# ADR 0002 — Migrações SQL puras
Status: aceito (F0). Decisão: migrador próprio (`schema_migrations`, arquivos up/down) em vez de ORM, para controle explícito de pgvector, FTS português, FKs compostas por usuário e futura RLS. Consequência: sem geração de tipos automática; repositórios tipados à mão e testados contra Postgres real.
