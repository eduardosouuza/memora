# ADR 0012 — Capturar com composição do Stitch

Data: 2026-10-25. Status: aceito.

## Referência

Projeto Stitch **Memora AI Life Assistant** (`13928994527518256366`), tela **Gravação Ativa com Consentimento** (`6a4ee6b9b84849fd8237633338dcec81`). HTML e imagem consultados pelo conector Stitch.

## Decisão

Reproduzir a composição em React Native no componente `CapturePanel`, compartilhado entre captura nativa e prévia web: cabeçalho, faixa de consentimento, cartão de cronômetro/ondas, transcrição, marcadores, controles e aviso de privacidade. Usar as cores da própria tela (`#131313`, `#0E0E0E`, `#1C1B1B`, `#201F1F`) independentemente da preferência global, como na referência escura.

Os controles nativos preservam consentimento, permissões, pausa, retomada, janela de captura e fila de upload. Ondas usam amostras reais de `useAudioRecorderState` com metering habilitado; sem medição ficam na linha de base. Descartar solicita confirmação e remove somente o arquivo da sessão atual. Marcadores são temporários e identificados como exclusivos da sessão, sem prometer persistência junto ao áudio.

O HTML da referência contém timer e ondas simulados, transcrição fictícia, rótulos de lossless/Whisper e garantia de criptografia não implementados. A aplicação usa duração real e textos correspondentes às capacidades existentes. Na web, o mesmo layout aparece em repouso e os controles de gravação ficam desabilitados. A imagem de marca quebrada da referência foi substituída por ícone vetorial; relógio/bateria do sistema não são simulados. Fonte nativa preservada, sem dependência de fontes externas.

## Validação e limites

Lint e typecheck mobile aprovados; 35 testes existentes de sessão, janela, experiência, API e fila aprovados. Isso não substitui testes dos novos controles em aparelho. Inspeção pelo Chrome bloqueada pelo Computer Use, que não conseguiu determinar a URL com segurança. Validar visual em aparelho, interrupções, medição e descarte antes de declarar paridade nativa.
