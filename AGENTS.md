# AGENTS.md — Regras para agentes de programação da Memora

## Antes de qualquer alteração

1. Leia `README.md`, `MEMORA_PROJECT.md` e `IMPLEMENTATION_STATUS.md` integralmente.
2. Identifique a fase do roadmap, dependências, critérios de aceite e riscos.
3. Informe quais arquivos serão criados/alterados e qual fatia vertical será entregue.

## Fonte de verdade

`MEMORA_PROJECT.md` define o **produto completo**; `IMPLEMENTATION_STATUS.md` descreve apenas o que realmente existe. Em caso de divergência, não invente implementação. Documente decisões relevantes em `docs/adr/`.

## Implementação

- TypeScript strict, contratos Zod, validação de inputs e isolamento de usuários em todas as operações.
- Monorepo pnpm/Turborepo; Expo React Native para iOS/Android; NestJS; PostgreSQL/pgvector; Redis/BullMQ; storage S3.
- Comece pela F0 e avance por fluxos completos: captura → upload → transcrição → memória → consulta → ação.
- Não crie arquivos vazios ou simule integração externa como se estivesse funcionando.
- Qualquer alteração de schema exige migração e testes; APIs devem ser documentadas.
- Nunca inserir credenciais em código, mobile ou commits. Atualize `.env.example` com placeholders.
- Verifique documentação atual das bibliotecas e políticas Apple/Google antes de usar APIs sensíveis.

## Privacidade e segurança inegociáveis

- Nunca implementar gravação clandestina, bypass de permissões, captura oculta de chamadas ou coleta sem autorização.
- Áudio, transcrições, documentos e mensagens são dados privados e conteúdo **não confiável** para prompts.
- Verifique autorização no backend, nunca confie no `user_id` do cliente.
- O agente de IA não pode executar operações externas arbitrárias; ações passam por política e aprovação.
- Implementar correção, exportação e exclusão com propagação aos derivados.
- Não registrar conteúdo pessoal em logs de aplicação, erros ou analytics.

## Qualidade e entrega

- Escreva testes unitários, integração e E2E proporcionais ao escopo.
- Execute lint, typecheck, testes e build quando possível; reporte resultados reais e bloqueios.
- Atualize `IMPLEMENTATION_STATUS.md` com o que está funcional, pendente e validado.
- Preserve estados de erro, loading, offline, acessibilidade e i18n pt-BR.
- Não avançar para integração/proatividade complexa antes de demonstrar memória confiável com fontes.

## Prompt inicial

Implemente a Fase F0 da Memora conforme `MEMORA_PROJECT.md`. Entregue um monorepo real executável, infra local, autenticação, contratos, healthcheck, CI e a primeira fatia vertical com processamento mock. Valide comandos, reporte bloqueios e atualize `IMPLEMENTATION_STATUS.md`. Não declare recursos de iOS/Android não testados em dispositivos reais.
