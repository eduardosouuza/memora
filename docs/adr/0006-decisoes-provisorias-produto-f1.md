# ADR 0001 — Decisões provisórias de produto para a F1

- **Status:** Proposta (provisória, revisável pelo PO)
- **Data:** 2026-10-24
- **Decisor:** A00 (Nori)
- **Registrado por:** A01 Product/UX Research
- **Origem:** dúvidas abertas da MEM-001 (`docs/product/personas-e-jornadas.md`)

## Contexto

A MEM-001 deixou 10 dúvidas de produto sem resposta no `MEMORA_PROJECT.md`. O A00 tomou as decisões abaixo para destravar a F1. Todas são provisórias e precisam ser revisadas pelo PO antes de virarem definitivas.

## Decisões

| # | Tema | Decisão provisória |
|---|------|--------------------|
| 1 | Aviso a terceiros | O aviso de consentimento a terceiros aparece em toda sessão de captura. |
| 2 | Menores | Na F1, o app é só para maiores de 18 anos. |
| 3 | Tarefas quando a gravação de origem é excluída | A tarefa continua existindo, mas perde o link de evidência e fica marcada como "fonte excluída". |
| 4 | Exclusão parcial de um trecho | Fica para a F2. |
| 5 | Retenção do áudio | O áudio fica guardado por 30 dias por padrão, e o usuário pode mudar esse prazo. O expurgo nos backups acontece em até 35 dias. |
| 6 | Limites na F1 | No máximo 60 minutos por sessão e 200 MB por upload. |
| 7 | Fila offline | Na F1 entra uma fila offline básica, que não pode perder áudio. A versão robusta fica para a F4. Isso resolve a divergência entre a §3 e a §19 do `MEMORA_PROJECT.md`. |
| 8 | Formato da exportação | Um zip com JSON e os arquivos de mídia. |
| 9 | Pergunta por voz ao Assistente | Fica para a F2. |
| 10 | Idiomas de STT na F1 | pt-BR e inglês (en). |

## Consequências

- As user stories e os critérios de aceite em `docs/product/personas-e-jornadas.md` devem seguir estas decisões. Onde elas estavam marcadas como **[Hipótese]**, passam a citar esta ADR.
- O A09 (Security/Privacy) precisa revisar os itens 1, 2, 3 e 5.
- Os itens 5, 6 e 7 afetam o backend, o mobile e a infraestrutura (A03, A04, A08, A11).
- O `MEMORA_PROJECT.md` deve ser atualizado na §3 ou na §19 para refletir o item 7.

## Revisão

Pendente de revisão pelo PO. Qualquer mudança gera uma nova ADR que substitui esta.
