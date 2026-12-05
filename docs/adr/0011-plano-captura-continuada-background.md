# ADR 0011 â€” Plano de captura contÃ­nua em segundo plano

**Data:** 2026-10-24  
**Status:** em execuÃ§Ã£o  
**Escopo:** aplicativo mobile Expo para iOS e Android

## DecisÃ£o

A Memora terÃ¡ uma sessÃ£o de captura iniciada pelo usuÃ¡rio, com consentimento por sessÃ£o, janela de horÃ¡rio configurÃ¡vel e continuidade enquanto o app estiver minimizado ou a tela bloqueada.

O Android usarÃ¡ foreground service com notificaÃ§Ã£o persistente. O iOS usarÃ¡ `UIBackgroundModes = audio` e `AVAudioSession` configurada para gravaÃ§Ã£o em segundo plano. O usuÃ¡rio sempre terÃ¡ um estado visÃ­vel e uma aÃ§Ã£o de parada.

Force-close nÃ£o serÃ¡ contornado. No iOS, deslizar o app para fora do App Switcher encerra a sessÃ£o e impede retomada automÃ¡tica. No Android, remover dos apps recentes pode manter o serviÃ§o, mas â€œForÃ§ar paradaâ€ encerra a sessÃ£o.

Chamadas telefÃ´nicas e Ã¡udio de outros aplicativos nÃ£o fazem parte da captura nativa. Chamadas poderÃ£o ser gravadas somente quando forem gerenciadas pela prÃ³pria Memora e houver consentimento dos participantes.

## O que jÃ¡ foi feito

- [x] Habilitar gravaÃ§Ã£o em segundo plano no plugin `expo-audio`.
- [x] Habilitar `allowsBackgroundRecording` no runtime.
- [x] Permitir `FOREGROUND_SERVICE_MICROPHONE` no Android.
- [x] Remover pausa automÃ¡tica ao mudar de `AppState`.
- [x] Atualizar o consentimento para explicar minimizaÃ§Ã£o e tela bloqueada.
- [x] Registrar limitaÃ§Ãµes de force-close no status do projeto.

## PrÃ³ximas fatias verticais

### F1 â€” SessÃ£o e janela de horÃ¡rio

- [ ] Criar configuraÃ§Ã£o persistida de dias da semana, hora inicial e hora final.
- [ ] Validar virada de meia-noite e fusos usando o relÃ³gio local do aparelho.
- [ ] Exibir o prÃ³ximo horÃ¡rio e o estado: agendada, ativa, pausada, encerrada ou interrompida.
- [ ] Exigir inÃ­cio explÃ­cito da primeira sessÃ£o; nÃ£o iniciar microfone a partir de tarefa silenciosa.
- [ ] Encerrar automaticamente no fim da janela e salvar o Ãºltimo bloco.
- [ ] Testar reducer e casos de horÃ¡rio com testes unitÃ¡rios.

### F2 â€” UX de captura sem confusÃ£o

- [ ] Criar tela â€œCaptura ambienteâ€ com resumo da janela configurada.
- [ ] Mostrar indicador persistente dentro do app: â€œGravandoâ€, duraÃ§Ã£o, prÃ³xima aÃ§Ã£o e botÃ£o â€œPararâ€.
- [ ] Explicar em uma frase que minimizar/bloquear continua e force-close interrompe no iOS.
- [ ] Adicionar confirmaÃ§Ã£o de parada e estado de sessÃ£o interrompida.
- [ ] Adicionar Live Activity/status no iOS quando a capacidade nativa estiver disponÃ­vel.
- [ ] Garantir VoiceOver/TalkBack para estado e aÃ§Ãµes.

### F3 â€” Ãudio local confiÃ¡vel

- [ ] Gravar em blocos, preferencialmente de 5 minutos, em diretÃ³rio persistente do app.
- [ ] Fechar e enfileirar cada bloco sem esperar o fim da sessÃ£o inteira.
- [ ] Registrar duraÃ§Ã£o, checksum, polÃ­tica de consentimento e estado de envio sem conteÃºdo pessoal em logs.
- [ ] Retomar upload apÃ³s offline, reinÃ­cio normal e retorno ao app.
- [ ] Aplicar retenÃ§Ã£o: apagar Ã¡udio local somente apÃ³s confirmaÃ§Ã£o de processamento/upload.

### F4 â€” TranscriÃ§Ã£o e memÃ³ria

- [ ] Enviar blocos pela fila existente com isolamento por usuÃ¡rio.
- [ ] Processar STT em ordem, com idempotÃªncia por bloco.
- [ ] Exibir progresso sem expor conteÃºdo em notificaÃ§Ãµes.
- [ ] Criar memÃ³ria somente com fonte vinculada ao bloco/transcriÃ§Ã£o.
- [ ] Implementar exclusÃ£o propagada de Ã¡udio, transcriÃ§Ã£o, embeddings e memÃ³rias derivadas.

### F5 â€” NotificaÃ§Ãµes e recuperaÃ§Ã£o

- [ ] Android: configurar texto, canal, aÃ§Ã£o â€œPararâ€ e comportamento ao remover a tarefa.
- [ ] iOS: notificaÃ§Ã£o/Live Activity para estado e retomada manual ao abrir o app.
- [ ] NÃ£o usar WebSocket ou push como mecanismo para reativar microfone apÃ³s force-close.
- [ ] Mostrar aviso de interrupÃ§Ã£o quando o sistema ou uma chamada interromper a sessÃ£o.

### F6 â€” ValidaÃ§Ã£o nativa e publicaÃ§Ã£o

- [ ] Gerar development build; Expo Go nÃ£o valida foreground service nem background audio completo.
- [ ] Testar iOS fÃ­sico: tela bloqueada, troca de app, interrupÃ§Ã£o por chamada, force-close, pouca bateria.
- [ ] Testar Android fÃ­sico: tela bloqueada, remoÃ§Ã£o dos recentes, Task Manager, forÃ§a parada, otimizaÃ§Ã£o de bateria.
- [ ] Medir consumo, aquecimento, armazenamento e perda de blocos em sessÃµes longas.
- [ ] Revisar textos de permissÃ£o, polÃ­tica de privacidade, exclusÃ£o e App Store/Google Play Data Safety.

## CritÃ©rios de aceite

- Uma sessÃ£o iniciada em primeiro plano continua gravando com o app minimizado e a tela bloqueada.
- O usuÃ¡rio sabe quando a captura estÃ¡ ativa e consegue parÃ¡-la sem abrir a tela principal.
- Cada bloco concluÃ­do pode ser reenviado sem duplicaÃ§Ã£o.
- O app nunca afirma continuar apÃ³s force-close no iOS.
- Nenhum Ã¡udio de chamada ou outro aplicativo Ã© capturado por APIs nÃ£o autorizadas.
- O comportamento real Ã© validado em pelo menos um aparelho fÃ­sico de cada plataforma antes de ser declarado funcional.

## Riscos e limites

- A gravaÃ§Ã£o contÃ­nua aumenta consumo de bateria, aquecimento e armazenamento.
- InterrupÃ§Ãµes do sistema, chamadas, Bluetooth e falta de espaÃ§o podem encerrar ou pausar uma sessÃ£o.
- OEMs Android podem aplicar otimizaÃ§Ãµes adicionais de bateria.
- A configuraÃ§Ã£o nativa exige novo build apÃ³s alteraÃ§Ãµes no `app.json`.

