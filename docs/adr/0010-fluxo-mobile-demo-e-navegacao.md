# ADR 0010 — Fluxo mobile e modo demonstração

Data: 2026-10-24. Status: aceita para a prévia F0/F1.

## Contexto

A tela inicial anterior não apresentava a arquitetura de uso diário prevista no produto: Início, Capturar, Memórias, Assistente, Tarefas e Ajustes. Login, consultas de memória e IA ainda não estão conectados ao mobile.

## Decisão

- Adotar onboarding em três passos e abas inferiores com Início, Memórias, Capturar, Assistente e Tarefas. Ajustes e Privacidade são rotas de stack.
- Criar um modo demonstração opt-in, indicado persistentemente na interface. O catálogo estático fica em `apps/mobile/src/experience/model.ts`; preferências locais, favoritos e marcações temporárias ficam em `experience/state.tsx`.
- Respostas do Assistente de demonstração são busca lexical local e só exibem citações presentes no catálogo. Sem evidência, a tela informa que não encontrou fonte.
- Manter captura de áudio nativa separada do modo demonstração. O modo pode explorar o fluxo, mas não transforma exemplos em dados reais nem desativa permissões.
- Usar ícones vetoriais acessíveis de `react-native-svg`, componentes de layout com áreas de toque de pelo menos 44 pontos, `fontScale` até 2 e safe areas. A barra inferior usa a API de Tabs do Expo Router, documentada para iOS e Android.

## Consequências

O usuário consegue percorrer a proposta completa e testar interações locais sem uma conta. O fluxo não cria falsa impressão de backend funcional: não há login, memória real, IA real, envio de perguntas, notificações ou lembretes reais. A integração futura deve substituir os adaptadores de demonstração por contratos autenticados e preservar as citações.

## Validação

`corepack pnpm --filter mobile typecheck`, lint, 31 testes mobile, 66 testes UI e exportação Expo para web, iOS e Android passaram. Nenhum teste foi executado em iPhone/Android físicos ou com VoiceOver/TalkBack nesta etapa.
