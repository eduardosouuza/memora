# 0017 — Plano de execução F1 real

Data: 2026-10-28

## Decisão

PostgreSQL + pgvector continua sendo a fonte de dados do produto. O
Firestore permanece apenas como artefato opcional de protótipo e não deve
ser apresentado como backend ativo. Firebase Auth continua sendo usado para
identidade; o servidor valida o token e os dados pessoais continuam no
repositório relacional.

## Sequência de entrega

1. **Infraestrutura local** — iniciar Docker/WSL, Postgres, Redis e RustFS;
   executar migrações e o smoke completo.
2. **Identidade** — persistência segura da sessão no mobile, configuração do
   projeto Firebase, login real, recuperação, revogação e troca de conta.
3. **Fluxo vertical** — captura consentida, upload, worker, STT real,
   extração validada, memória com evidência e exclusão propagada.
4. **Consulta** — indexação de embeddings, busca híbrida tenant-scoped,
   resposta grounded e avaliação contra ausência de evidência e prompt
   injection.
5. **Ações** — tarefas confirmadas, agenda de lembretes no servidor, push,
   retries, fuso horário e auditoria.
6. **Validação nativa** — Android e iOS reais: permissões, bloqueio,
   interrupções, offline, troca de conta e notificações.
7. **Privacidade e operação** — exportação, exclusão de conta, retenção,
   rate limit, logs sem PII, RLS, App Check e CI remoto.

## Critério de conclusão

Uma etapa só é marcada como concluída quando existe teste automatizado ou
evidência de execução no ambiente correspondente. Build web ou teste unitário
não substitui validação de backend real, credencial real ou dispositivo real.

## Bloqueios externos

- Docker Desktop/WSL precisa estar disponível para o smoke de infraestrutura.
- Firebase precisa fornecer um projeto configurado e credenciais públicas do
  app.
- STT/LLM/embeddings precisam de credenciais e orçamento de teste.
- Validação de gravação, tela bloqueada e notificações precisa de aparelhos.

## Progresso em 2026-10-28

- Docker Desktop foi iniciado e os serviços locais ficaram saudáveis.
- Migrações `0001`–`0005` foram aplicadas no PostgreSQL/pgvector.
- Bucket `memora-local` foi criado no RustFS.
- O smoke de API + worker + Redis + Postgres + RustFS passou usando JWT de
  teste e STT mock.
- A configuração pública do app Web Firebase foi consultada para o projeto
  `memora-cfd58` e já está em `apps/mobile/.env`.
- Permanecem pendentes login real, STT/LLM/embeddings reais e testes em
  aparelhos físicos.
