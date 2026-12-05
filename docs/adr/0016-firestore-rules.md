# 0016 — Regras de segurança Firestore (opcional)

Data: 2026-10-27. Escopo: segurança defensiva para eventual uso de Firestore.

## Contexto

O backend principal da Memora é NestJS + PostgreSQL/pgvector. Firestore não é usado nesta fase (ver ADR 0014). Ainda assim, mantemos `firestore.rules` e `firestore.indexes.json` na raiz para o caso de uso futuro ou de protótipos.

## Decisão

- Acesso negado por padrão (`allow read, write: if false`).
- Dados sob `users/{userId}` acessíveis apenas pelo próprio UID autenticado.
- Subcoleções aninhadas herdam a mesma regra de propriedade.
- Índices básicos para `memories` e `captures` por `ownerId` + data.

## Consequências

- Nenhum acesso público.
- Validação de autenticação obrigatória em toda operação.
- Se Firestore for adotado, revisar regras e índices conforme os contratos reais.
