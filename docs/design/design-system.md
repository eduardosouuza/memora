# Design system da Memora (`@memora/ui`) — MEM-007 (F1)

> Base: `MEMORA_PROJECT.md` §10/§11/§12/§15 e `docs/product/personas-e-jornadas.md` (P1–P7, J1/J3/J4/J5). Especifica **UI**; nada aqui afirma que a funcionalidade existe. Hoje (F0) o processamento é *mock* e `apps/mobile` ainda não usa este pacote.

Pacote: `packages/ui`. Alvo: React Native + Expo (iOS/Android). Status: componentes base com **typecheck, lint, testes de tokens (vitest) e testes de renderização/acessibilidade (jest-expo + Testing Library)**; ainda **não validados em dispositivo real nem com VoiceOver/TalkBack** (ver Pendências).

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
| Gravação | `colors.ts` | `recording`/`textOnRecording`: exclusivos do indicador de gravação real; nunca decorativos. |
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

`Text`, `Button` (primary/secondary/ghost/destructive, `loading`), `Screen` (prop `banner`; safe area fica no app), `Card` (opcionalmente pressionável), `TextField`, `ListItem`, `EmptyState`, `LoadingState`, `ErrorState`, `SuccessState`, `OfflineBanner` (recebe `visible`; a detecção de rede é do app), `Toast` (sem auto-dismiss quando tem ação), `Toggle`, `ConfirmDialog`, `RecordingIndicator` (recebe `status` e `elapsedMs` do gravador real; não renderizar sem gravação ativa/pausada).

## Padrão de estados de tela

Toda tela que carrega dados deve tratar **os cinco estados** explicitamente, nesta precedência:

1. **Carregando** → `LoadingState` (primeira carga). Recarga com dados presentes: manter conteúdo e indicar `busy`.
2. **Erro** → `ErrorState` com causa compreensível e “Tentar novamente” quando faz sentido.
3. **Vazio** → `EmptyState` explicando o que aparece ali e a próxima ação real.
4. **Offline** → `OfflineBanner` via `Screen banner`, sem bloquear dados em cache; ações que exigem rede ficam desabilitadas com explicação.
5. **Sucesso** → `Toast` (ação leve, com “Desfazer” quando possível) ou `SuccessState` (fim de fluxo).

### Decisões de produto aplicadas (ADR 0006, provisórias)

| # | Decisão | Efeito na UI |
|---|---|---|
| 1 | Aviso a terceiros em toda sessão | Etapa obrigatória antes de cada gravação na Captura |
| 3 | Tarefa com fonte apagada é mantida como "fonte excluída" | Rótulo textual em Tarefas; `ConfirmDialog` de exclusão informa isso |
| 7 | Fila offline básica na F1 (capturas) | Estado "Aguardando envio"; nunca descartar áudio |
| 9 | Pergunta por voz só na F2 | Assistente apenas com campo de texto |

Também refletidas: 18+ (#2), retenção 30 dias/expurgo 35 dias (#5), limites 60 min/200 MB (#6), exportação zip JSON+mídia (#8). Mudança no ADR exige revisar esta seção.

### Regras transversais das telas F1

- **Dark mode**: toda tela usa apenas tokens de `useTheme().colors`; nenhuma cor literal (exceto sombra). Testar nos dois temas com fonte máxima.
- **Offline** (ADR 0006 #7): a F1 tem **fila offline básica de capturas**, que não pode perder áudio; a versão robusta é F4. Busca/assistente/tarefas remotas ficam desabilitadas com explicação; não simular resultado local.
- **Sem som como único sinal** (P5): todo estado tem texto visível; háptico é complemento [Hipótese].
- **Nada de recurso inexistente**: botão/fluxo só aparece quando a API correspondente existir. Itens F2+ (importação de arquivos, digest, calendário externo, offline completo) **não** aparecem na F1, nem como "em breve" clicável.
- **Linguagem simples** (P2): frases curtas, sem jargão jurídico; ações com verbos ("Parar gravação", "Excluir sessão").

### Especificação das telas F1

Navegação (§15): Início · Capturar · Memórias (timeline, detalhe) · Assistente (busca/chat) · Tarefas · Ajustes.

#### 1. Onboarding e consentimento (🔒 1)
- **Conteúdo**: confirmação de maioridade (F1 só para maiores de 18; ADR 0006 #2); 2–3 telas de valor ("lembre com fontes"), o que o app **não** faz (não ouve em segundo plano, não grava chamadas), aceite de termos/privacidade com versão (`consents.policy_version`), criação/entrada de conta. Microfone **não** é pedido aqui (só no contexto da captura).
- **Estados**: carregando = `Button loading` ao enviar aceite/login; erro = `ErrorState`/texto inline sem dados pessoais; offline = `OfflineBanner` + botão de continuar desabilitado com explicação; sucesso = vai para Início com `Toast` "Conta pronta". Vazio: n/a.
- **A11y**: título `header` por etapa e "Etapa 2 de 3" no rótulo; links de termos como `link`; aceite é um `Toggle`/checkbox explícito, nunca pré-marcado.

#### 2. Início
- **Conteúdo**: ação principal "Capturar"; últimas sessões com status real de processamento; tarefas/lembretes próximos. Sem resumo diário (opt-in, F3).
- **Estados**: vazio = `EmptyState` "Ainda não há capturas" + ação "Fazer primeira captura"; carregando = `LoadingState`; erro = `ErrorState` com retry; offline = banner + dados em cache somente leitura se existirem; sucesso: n/a.
- **A11y**: cartões como `Card onPress` com rótulo completo ("Sessão de 12/10, 15h, transcrevendo").

#### 3. Captura (J1, US-J1-1..5)
- **Antes de gravar**: aviso a terceiros (🔒 3) — "Se houver outras pessoas, avise e peça permissão antes de gravar. O app não garante a legalidade da gravação." Aparece em **toda sessão**, sem opção de dispensar (ADR 0006 #1); o usuário confirma antes de o gravador iniciar. Limite de 60 min por sessão e 200 MB por upload (ADR 0006 #6): avisar antes do fim e encerrar com segurança. Avisos de bateria/armazenamento baixos (E10) quando o app conseguir medir.
- **Permissão de microfone**: pedida no primeiro toque em "Capturar". Negada → `ErrorState` "Sem acesso ao microfone" + "Abrir Ajustes", sem loop de pedido; demais abas seguem utilizáveis (US-J1-2).
- **Gravando**: `RecordingIndicator status="recording"` persistente no topo, com timer do gravador real; botões grandes (≥ 48pt) "Pausar"/"Retomar" e "Parar" (`Button`; "Parar" sempre visível). Marcação de momento só se implementada no gravador.
- **Regra dura**: o indicador só existe enquanto o gravador reporta estado ativo/pausado. Interrupção (chamada, sistema) → estado real ("Gravação pausada pelo sistema"), trecho preservado (US-J1-4). Background **não** é prometido sem teste em aparelho.
- **Estados**: carregando = preparando gravador / "Enviando" com progresso real; erro = falha de upload com "Tentar novamente", arquivo local mantido; offline = sessão vai para a fila local com status "Aguardando envio" e é enviada ao reconectar, sem duplicar (idempotência); áudio nunca é descartado pela fila; sucesso = `Toast` "Captura enviada" e status "Transcrevendo". Vazio: n/a.
- **A11y**: início/parada anunciados (`announceForAccessibility`); indicador = cor + ponto + texto; `Parar` alcançável primeiro pelo leitor de tela durante a gravação.

#### 4. Timeline (Memórias)
- **Conteúdo**: sessões/memórias por data com status (`enviando → transcrevendo → extraindo → para revisar → salvo`), filtro por período (US-J3-5).
- **Estados**: vazio = "Nenhuma memória neste período"; carregando = `LoadingState` / `busy` na paginação; erro = `ErrorState`; offline = cache + banner; sucesso: n/a.
- **A11y**: `ListItem` com rótulo "título, data, status"; agrupadores de data como `header`.

#### 5. Detalhe da memória / sessão com fontes (US-J1-6, J4)
- **Conteúdo**: transcrição com timestamps, resumo, itens candidatos com Aceitar/Editar/Descartar (🔒 4); cada memória mostra **fonte** (sessão, horário, trecho), **confiança** e tipo (*fala citada* / *hipótese* / *fato confirmado*, E13). Contradições exibem ambas as versões com fontes (E12). "Áudio não retido" quando aplicável (US-J1-7).
- **Ações**: Corrigir (nova versão + histórico), Ocultar, Esquecer, Excluir sessão — exclusões via `ConfirmDialog` listando o que será afetado (US-J4-3): tarefas derivadas **são mantidas e marcadas "Fonte excluída"** (ADR 0006 #3); prazo de expurgo em backups de até 35 dias (ADR 0006 #5).
- **Estados**: vazio = "Nenhum item extraído" (não inventar); carregando = processando com etapa real; erro = falha de STT/extração com retry (E15); offline = somente leitura; sucesso = `Toast` "Correção salva" / `SuccessState` após exclusão.
- **A11y**: confiança em texto ("confiança baixa"), não só cor; citações como `button` "Abrir trecho de 15:02".

#### 6. Busca / chat (Assistente, J3)
- **Conteúdo**: pergunta **somente por texto** na F1; pergunta por voz é F2 (ADR 0006 #9) e não deve aparecer, nem como "em breve"; resposta sempre com citações tocáveis ou "Não encontrei isso nas suas memórias" (`insufficientEvidence`). Ação proposta pelo assistente aparece como cartão de aprovação, nunca executada direto.
- **Estados**: vazio = sugestões de perguntas genéricas (sem dados do usuário); carregando = `busy` com "Procurando nas suas memórias…"; erro = mensagem + "Tentar novamente"; offline = campo desabilitado com explicação; sucesso = resposta com fontes.
- **A11y**: nova resposta anunciada via live region; citações navegáveis em sequência.

#### 7. Tarefas e lembretes (J5)
- **Conteúdo**: lista de tarefas/lembretes com data no fuso do usuário e link para a origem (US-J5-5); se a gravação de origem foi excluída, a tarefa permanece, sem link, com o rótulo **"Fonte excluída"** em texto (não só ícone/cor) e no `accessibilityLabel` (ADR 0006 #3); sugestões vindas de capturas exigem confirmação (🔒 5). Aviso persistente se notificações do sistema estiverem desativadas, com "Abrir Ajustes" (US-J5-4).
- **Estados**: vazio = "Nenhuma tarefa"; carregando = `LoadingState`; erro = falha ao salvar visível; offline = criação desabilitada (a fila offline da F1 cobre só capturas); sucesso = `Toast` "Lembrete agendado para amanhã, 10:00" com "Desfazer".
- **A11y**: conclusão via `Toggle`/checkbox com estado `checked`; data lida por extenso.

#### 8. Configurações e exclusão (J4, US-J4-4/5)
- **Conteúdo**: retenção de áudio (padrão 30 dias, ajustável, incluindo "apagar áudio após transcrever"; ADR 0006 #5), notificações/quiet hours, exportação de dados (assíncrona, zip com JSON + mídia, aviso quando pronta; ADR 0006 #8), excluir conta (verificação adicional + job com status), sair. Integrações/automação = F3, não exibir.
- **Estados**: carregando = ao salvar/gerar; erro = falha ao salvar/exportar com retry; offline = alterações desabilitadas; sucesso = `Toast` "Salvo" / `SuccessState` "Exclusão solicitada" com status consultável e prazo. Vazio: n/a.
- **A11y**: área destrutiva separada visualmente e por `header`; `ConfirmDialog` com rótulo específico ("Excluir conta e todos os dados"); exclusão em massa exige confirmação adicional.

## Testes

- `pnpm --filter @memora/ui test` roda **vitest** (tokens, contraste, utilitários puros: `*.test.ts`) e **jest-expo + @testing-library/react-native v14** (componentes: `*.test.tsx`).
- Os testes de componentes cobrem roles, labels, states (disabled/busy/checked), alvos ≥ 44pt, anúncios (`announceForAccessibility`), `ConfirmDialog`, `Toggle`, `Toast` com ação, `RecordingIndicator`, dark mode e reduce motion.
- Regra: `accessibilityRole="alert"` só vale em elemento `accessible`; contêineres com botões não podem ser `accessible` (esconderiam os filhos). Por isso o alerta do Toast fica na mensagem e o diálogo se anuncia ao abrir.

## Pendências

- Validação manual com VoiceOver (iOS) e TalkBack (Android) em dispositivos reais, fontScale máximo e reduzir movimento.
- Validar textos de consentimento com A09/jurídico (ADR 0006 itens 1, 2, 3 e 5 dependem de revisão A09/PO).
- Integração com `apps/mobile` (ainda sem app Expo funcional), safe area e NetInfo no app.
- Fontes customizadas e ícones (hoje fonte do sistema; “✕” textual no Toast).
