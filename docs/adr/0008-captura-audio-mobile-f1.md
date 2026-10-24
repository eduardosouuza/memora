# ADR 0008 — Captura de áudio e fila de upload no mobile (F1, MEM-004)

- **Status:** Aceita (F1, revisável após testes em aparelhos reais)
- **Data:** 2026-10-24
- **Autor:** A03 (Mobile)

## Contexto
MEM-004 pede captura iniciada pelo usuário com indicador visível, pausa/retomada/parar, aviso a terceiros por sessão (ADR 0006 #1), limite de 60 min (ADR 0006 #6) e fila offline que não perde áudio (ADR 0006 #7), usando as rotas existentes `POST /v1/captures`, `/upload-url` e `/complete`.

## Decisões
1. **`expo-audio` (SDK 58)** em vez de `expo-av` (descontinuado para áudio). Preset `HIGH_QUALITY` (AAC/.m4a, enviado como `audio/m4a`).
2. **Sem gravação em segundo plano.** Config plugin com `enableBackgroundRecording: false` e `enableBackgroundPlayback: false`; `setAudioModeAsync({ allowsBackgroundRecording: false })`; `FOREGROUND_SERVICE_MICROPHONE` bloqueada no Android. Prebuild verificado: sem `UIBackgroundModes` no iOS e só `RECORD_AUDIO` no Android. Ao sair do app, a gravação é **pausada** e o usuário é avisado. Tela mantida acesa (`expo-keep-awake`) só durante a gravação.
3. **Consentimento por sessão:** a máquina de estados (`src/capture/session.ts`) só permite `recording` após `CONSENT_CONFIRMED`; cada `REQUEST_START` zera o consentimento. A versão do texto (`CONSENT_POLICY_VERSION`) é enviada em `consentPolicyVersion` ao criar a captura.
4. **Criação da captura no backend acontece na fila, após parar**, não no início: permite gravar offline. O consentimento foi dado antes da gravação, localmente; o registro no servidor ocorre no primeiro envio.
5. **Fila pura (`src/upload/queue.ts`)** com I/O injetado; etapas `pending_create → pending_upload → pending_complete → done`, cada transição persistida (AsyncStorage, só metadados). Backoff exponencial com jitter (2 s → 10 min, 12 tentativas para erros transitórios: rede, 408, 429, 5xx). 401 pausa a fila sem gastar tentativas. 4xx permanente → `failed`, com retry manual. URL assinada é pedida de novo a cada tentativa (expira em 5 min). `invalid_state` no `complete` é confirmado via `GET /v1/captures/:id` (caso de crash após complete). O arquivo local só é apagado após `complete` aceito.
6. Gravações são movidas de cache para `Paths.document/recordings` (o SO pode limpar o cache).

## Limitações conhecidas
- **Sem login no app ainda:** `getSessionToken()` retorna `null` até existir o fluxo OIDC; a fila fica em "aguardando login" e o áudio permanece no aparelho. Nenhum token é embutido.
- Crash entre `POST /captures` e a persistência do `captureId` pode gerar uma captura órfã em `created` no backend (não há chave de idempotência na API). Sugestão para A04: aceitar `Idempotency-Key`.
- SHA-256 lê o arquivo inteiro na memória (≤ ~60 MB para 60 min); streaming fica para depois.
- Arquivos locais aguardando envio **não estão criptografados** além da proteção padrão do sandbox do SO (pendente avaliação A09).
- Processamento da fila só com o app em primeiro plano (sem background fetch). Detecção de conectividade via `/v1/health`.
- Interrupções do sistema (ligação, Siri, outro app tomando o áudio) não foram tratadas especificamente além da pausa ao sair do app; precisam de teste em aparelho.
- **Expo Go não é alvo**: usar dev build (`npx expo run:ios|android` ou EAS `development`), pois as permissões/config plugins só valem em build nativo.

## Consequências
Nada foi validado em iPhone/Android reais. Pendente teste em aparelho: permissões (negada/bloqueada), indicador, pausa ao ir para segundo plano, limite de 60 min, upload real para S3 e retomada após matar o app.
