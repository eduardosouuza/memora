# ADR 0015 — Fluxos da conta, transcrição e lembretes locais

Data: 2026-10-27. Estado: implementação local; ativação externa pendente.

## Contexto e decisão

O usuário solicitou implementar biblioteca, áudio real, assistente com fontes, tarefas e lembretes, com Codex implementando e Kilo revisando pelo terminal. A decisão anterior de adotar Firestore continua válida. A consulta `firestore:databases:list --project memora-cfd58` falhou por ausência de autenticação no CLI. Não foi possível identificar edição/região nem provisionar ou validar Firestore. Portanto, esta entrega estende o contrato `MemoraRepository` e a implementação PostgreSQL já existente; não declara migração para Firestore.

## Fluxos

- Notas criam captura textual, segmento original e memória confirmada em transação. Todas as operações recebem o usuário derivado do JWT. Correções usam versão otimista, preservam a fonte original e invalidam embeddings e tarefas derivadas; a versão da correção é auditada sem conteúdo pessoal.
- Memórias, fontes, chat e tarefas da conta usam cliente HTTP autenticado; troca de sessão descarta respostas atrasadas e remonta telas. Exemplos continuam separados no modo demonstração.
- O assistente permanece extrativo: busca lexical, conteúdo dos registros e citações clicáveis com timestamps. Não há geração por LLM nem busca vetorial conectada. Ausência de resultados retorna `insufficientEvidence`. Uma correção não reescreve o áudio original: conteúdo corrigido e fonte original são apresentados separadamente.
- `OpenAiSttProvider` usa `whisper-1`, `verbose_json` e timestamps de segmentos. A chave só existe no backend. O limite desta implementação é 24 MiB por arquivo, nos formatos m4a/mp4/wav/webm. Sem divisão de áudios longos; AAC bruto é rejeitado. Mock permanece uma opção explícita de desenvolvimento/teste e não é permitido no worker de produção.
- A extração de memória é determinística e literal: preserva cada trecho transcrito, sugere categoria por palavras e não executa instruções do conteúdo. Não é resumo semântico por LLM; candidatos exigem revisão.
- Segmentos e memórias são publicados juntos em transação, com trava na captura; reentrega não duplica e exclusão concorrente não recria a captura. Falhas de fila não deixam captura `queued` sem possibilidade de reenvio. Remoção do objeto precede a exclusão do banco para manter referência em caso de erro de storage; ainda não há outbox de exclusão para garantias distribuídas completas.
- Tarefas só são criadas mediante `confirmed: true`; confirmação repetida devolve a mesma tarefa. Lembrete usa data absoluta UTC e é exibido no fuso do aparelho.
- Notificações são **locais**, via expo-notifications, e exigem permissão. Não há push remoto/APNs/FCM ou entrega sincronizada entre aparelhos. O texto na tela bloqueada é genérico. Agendamentos de outra conta são cancelados; os da conta atual ficam preservados durante indisponibilidade de rede. Alterações em outro aparelho são reconciliadas quando o app voltar ao primeiro plano e conseguir consultar a API.
- O app retoma uploads persistidos ao abrir, entrar na conta ou voltar ao primeiro plano. Falha em persistir uma gravação mantém a tela para nova tentativa. A gravação é vinculada à conta que concedeu consentimento e para se a conta mudar.

## Consequências e limites

Firestore, autenticação real, PostgreSQL/Redis/S3 acessíveis, chave STT e aparelhos físicos são dependências para a validação ponta a ponta real. Testes com respostas HTTP controladas não comprovam qualidade da transcrição nem entrega de notificação no sistema operacional. Sem alegação de captura ilimitada, fragmentação de áudio, push remoto, backup criptografado de fila, persistência de login ou publicação em loja.

## Referências consultadas

- [OpenAI: transcrição de arquivos](https://developers.openai.com/api/docs/guides/speech-to-text)
- [Expo SDK 58: notificações](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/)
- [Expo SDK 58: áudio](https://docs.expo.dev/versions/v58.0.0/sdk/audio/)
- [Android: restrições de serviços em segundo plano](https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start)
- [Apple: revisão de apps, seção 2.5.14](https://developer.apple.com/app-store/review/guidelines/)
