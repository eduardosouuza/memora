# Design system da Memora (`@memora/ui`)

Pacote: `packages/ui`. Alvo: React Native + Expo (iOS/Android). Status: componentes base com **typecheck, lint e testes de tokens**; ainda **não validados em dispositivo real nem com VoiceOver/TalkBack** (ver Pendências).

## Uso

```tsx
import { ThemeProvider, Screen, Text, Button } from '@memora/ui';

<ThemeProvider preference="system">{/* 'system' | 'light' | 'dark' */}
  <Screen><Text variant="title">Memórias</Text></Screen>
</ThemeProvider>
```

`useTheme()` expõe `colors`, `typography`, `spacing`, `radii`, `elevation`, `touchTarget`, `motion`, `fontScale`, `reduceMotion` e `duration(nome)`.

## Tokens (`src/tokens`)

| Grupo | Arquivo | Notas |
|---|---|---|
| Cores claro/escuro | `colors.ts` | Mesmas chaves nos dois temas; dark mode via `useColorScheme`. |
| Contraste | `contrast.ts` | Fórmula WCAG 2.x; `contrastPairs` lista os pares obrigatórios. |
| Tipografia | `typography.ts` | `display 32`, `title 24`, `heading 20`, `body 16`, `bodyStrong 16`, `label 14`, `caption 13`. Line-height ≥ 1,2×. |
| Espaçamento | `layout.ts` | `xxs 2 · xs 4 · sm 8 · md 12 · lg 16 · xl 24 · xxl 32 · xxxl 48`. |
| Raios | `layout.ts` | `sm 6 · md 10 · lg 16 · xl 24 · pill`. |
| Elevação | `layout.ts` | `none/low/medium/high` (sombra iOS + `elevation` Android). |
| Alvo de toque | `layout.ts` | `min 44` (HIG), `comfortable 48` (Material). |
| Motion | `motion.ts` | `fast 150 · normal 250 · slow 400` ms; `resolveDuration` zera com “Reduzir movimento”. |

Contraste verificado por teste (`pnpm --filter @memora/ui test`): texto ≥ **4,5:1**, bordas de controles/foco ≥ **3:1**, nos dois temas. Nova cor ou novo par texto/fundo **exige** entrada em `contrastPairs`.

## Regras de acessibilidade

1. **Papéis e estados**: todo elemento interativo define `accessibilityRole`, `accessibilityLabel` (padrão = texto visível) e `accessibilityState` (`disabled`, `busy`, `checked`). Títulos (`display/title/heading`) recebem `role="header"`.
2. **Alvos de toque ≥ 44pt** (usamos 48 em botões, campos, linhas e toggles). Toggle: a linha inteira é o alvo.
3. **Dynamic Type / Tamanho da fonte**: `allowFontScaling` sempre ligado, teto `MAX_FONT_SCALE = 2`. Layouts não podem ter altura fixa para texto; use `minHeight` e quebra de linha.
4. **Cor nunca é o único sinal**: erros têm texto; toasts têm mensagem e borda de tom.
5. **Reduzir movimento**: use `theme.duration()`; nada de animação essencial para entender o estado.
6. **Anúncios**: erro, sucesso, toast e offline usam live region / `announceForAccessibility`.
7. **Formulários**: rótulo sempre visível (placeholder não é rótulo); erro abaixo do campo e anunciado.
8. **Ações destrutivas**: `ConfirmDialog` com rótulo explícito (“Excluir 12 memórias”, nunca “OK”), cancelar primeiro, texto dizendo se é irreversível.
9. **Privacidade**: mensagens de erro/toast não exibem conteúdo pessoal (transcrições, áudio, mensagens) nem vão para logs/analytics.
10. **Idioma**: textos padrão em pt-BR; aceitar override por props para i18n.

## Componentes

`Text`, `Button` (primary/secondary/ghost/destructive, `loading`), `Screen` (prop `banner`; safe area fica no app), `Card` (opcionalmente pressionável), `TextField`, `ListItem`, `EmptyState`, `LoadingState`, `ErrorState`, `SuccessState`, `OfflineBanner` (recebe `visible`; a detecção de rede é do app), `Toast` (sem auto-dismiss quando tem ação), `Toggle`, `ConfirmDialog`.

## Padrão de estados de tela

Toda tela que carrega dados deve tratar **os cinco estados** explicitamente, nesta precedência:

1. **Carregando** → `LoadingState` (primeira carga). Recarga com dados presentes: manter conteúdo e indicar `busy`.
2. **Erro** → `ErrorState` com causa compreensível e “Tentar novamente” quando faz sentido.
3. **Vazio** → `EmptyState` explicando o que aparece ali e a próxima ação real.
4. **Offline** → `OfflineBanner` via `Screen banner`, sem bloquear dados em cache; ações que exigem rede ficam desabilitadas com explicação.
5. **Sucesso** → `Toast` (ação leve, com “Desfazer” quando possível) ou `SuccessState` (fim de fluxo).

Guia por tela futura (orientação de design; **nenhuma dessas telas existe ainda** e não devem ser criadas simulando funcionalidade inexistente):

| Tela | Vazio | Carregando | Erro | Offline | Sucesso |
|---|---|---|---|---|---|
| Onboarding | — | Ao salvar preferências | Falha ao criar conta/entrar | Bloqueia cadastro, explica | `SuccessState` ao concluir |
| Home | Sem memórias: convidar a primeira captura | Resumo inicial | Falha ao carregar resumo | Mostrar cache + banner | — |
| Captura | — | Upload/processamento com progresso | Falha de upload com retry; nunca perder o arquivo local | Enfileirar localmente e avisar | Toast “Captura enviada” |
| Timeline | Nenhum item no período | Paginação | Falha ao carregar página | Cache + banner | — |
| Memórias | Nenhuma memória | Detalhe/fonte | Fonte indisponível | Somente leitura do cache | Toast ao corrigir |
| Busca/chat | Sem resultados: sugerir reformular | Resposta em andamento (`busy`) | Falha da consulta | Desabilitar envio | Resposta sempre com fontes |
| Tarefas | Nenhuma tarefa | Lista | Falha ao salvar | Fila local, se suportado | Toast com “Desfazer” |
| Permissões | — | Verificando status | Permissão negada: explicar e levar a Ajustes; nunca contornar | — | Status concedido visível |
| Configurações | — | Ao salvar | Falha ao salvar | Desabilitar alterações remotas | Toast “Salvo” |
| Exportação | — | Geração com progresso | Falha com retry | Bloquear início | `SuccessState` com local do arquivo |
| Exclusão | — | Exclusão em andamento (`busy`) | Falha parcial: dizer o que restou | Bloquear | `SuccessState` confirmando propagação aos derivados |

Exclusão (conta, memórias, capturas) **sempre** passa por `ConfirmDialog`.

## Pendências

- Testes de renderização de componentes (ex.: `@testing-library/react-native` + jest-expo) e testes de acessibilidade automatizados.
- Validação manual com VoiceOver (iOS) e TalkBack (Android) em dispositivos reais, fontScale máximo e reduzir movimento.
- Integração com `apps/mobile` (ainda sem app Expo funcional), safe area e NetInfo no app.
- Fontes customizadas e ícones (hoje fonte do sistema; “✕” textual no Toast).
