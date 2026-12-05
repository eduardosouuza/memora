# ADR 0009 — Direção visual clean da Memora

Data: 2026-10-24. Status: aceita para a interface F0/F1.

## Contexto

O usuário pediu foco no design com referência em https://toki.com/pt. A página pública e um exemplo visual de memória foram consultados. O app existente tinha uma tela inicial técnica e captura nativa, sem login ou biblioteca de memórias conectados.

## Decisão

- Adotar fundo off-white, texto carvão, verde discreto, títulos grandes, espaços amplos, cartões arredondados e botões em cápsula. Preservar identidade própria; não copiar logotipo, imagens ou textos do Toki.
- Redesenhar Início e Capturar. O Início apresenta uma ação principal, instruções expansíveis, exemplo explicitamente ilustrativo e status real do servidor com retry. Não exibir memórias, métricas ou resultados de IA fictícios como dados do usuário.
- Consumir `@memora/ui/tokens` no app. O hook local usa o React/React Native do app; componentes de `@memora/ui` ficam para integração posterior, pois o pacote de desenvolvimento ainda usa versões de React/React Native diferentes das do app.
- Usar fonte do sistema, marca geométrica em Views e nenhum download de fonte ou imagem em runtime. Modo escuro segue o sistema, sem animações automáticas.
- Layout em duas colunas a partir de 900 pontos, colunas empilhadas em telas menores ou fontScale elevado. Preservar safe areas, títulos sem altura fixa e controles com mínimo de 44 pontos.
- Preservar consentimento, permissões, timer, pausa, parada e fila nativos. O navegador recebe `capture.web.tsx` explicativo porque a persistência usa `expo-file-system` nativo. Não oferecer gravação web sem persistência funcional.

## Validação e limites

Lint e typecheck recursivos, 66 testes UI (incluindo contraste nos dois temas), 25 testes mobile e builds/exportações aprovados nesta iteração. Navegador conectado indisponível: não foi feita inspeção visual renderizada ou teste de interação. Dispositivos físicos, VoiceOver/TalkBack, escala máxima e fluxo de upload autenticado continuam pendentes. A exportação não comprova funcionamento em aparelho.

## Consequências

Nenhuma mudança em banco, APIs, consentimento ou processamento de IA. O backend continua mock e a apresentação não promete recursos posteriores do roadmap. A prévia web é navegável, mas a captura permanece uma capacidade nativa em desenvolvimento.
