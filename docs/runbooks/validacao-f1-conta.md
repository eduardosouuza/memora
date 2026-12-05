# Ativação e validação F1 da conta

## Pré-requisitos

1. Firebase Authentication configurado e e-mail/senha habilitado. Concluir login do CLI para identificar o Firestore; sua migração permanece pendente.
2. Para executar o backend implementado nesta entrega: PostgreSQL/pgvector com migrações 0001–0005; S3 compatível e Redis para processamento assíncrono. Não apontar os testes de migração para banco de produção: eles executam rollback.
3. No `.env` do backend/worker, definir `STT_PROVIDER=openai` e `OPENAI_API_KEY` localmente, sem enviar a chave em chat ou commit. Para produção, usar secret manager. `LLM_PROVIDER` e `EMBEDDING_PROVIDER` não são usados por este fluxo extrativo.
4. `EXPO_PUBLIC_API_URL` deve ser alcançável pelo celular (IP da máquina na rede local ou HTTPS). URLs assinadas do S3 também precisam ser alcançáveis; `localhost` no celular aponta para o próprio celular.
5. Gerar uma nova development build após alterar plugins nativos. Exportar bundles não instala nem valida o app. Notificações remotas não fazem parte desta implementação.

```powershell
# PowerShell · terminal · Memora · Windows · Node/pnpm
corepack pnpm -r --if-present build
node --env-file=.env packages/database/dist/cli.js up
corepack pnpm api:start
# Em outro terminal, com o mesmo .env:
corepack pnpm worker:start
# Em outro terminal:
corepack pnpm mobile:start
```

## Critérios em aparelho (todos pendentes nesta entrega)

Registrar modelo do aparelho, versão do OS, build do app, data e resultado. Usar duas contas de teste e conteúdo sintético.

| Caso | Procedimento | Resultado esperado |
|---|---|---|
| Nota | Sair do modo demonstração; entrar como A; criar nota, fechar e reabrir biblioteca | Texto persistido na conta, fonte disponível |
| Correção | Abrir memória, editar; tentar salvar versão antiga em outro cliente | Nova versão; conflito na antiga; tarefas derivadas removidas |
| Fonte | Gravar “Preciso comprar pão amanhã”; parar e salvar; atualizar biblioteca | Transcrição real; memória candidata; fonte com trecho e tempo |
| Ausência de evidência | Perguntar por informação nunca salva | Mensagem explícita sem fonte inventada |
| Consentimento | Negar permissão de microfone; cancelar consentimento | Nenhum áudio gravado; instrução de recuperação |
| Bloqueio de tela | Iniciar sessão consentida; bloquear por 60 s; desbloquear e parar | Indicador nativo; conferir continuidade real no arquivo/transcrição |
| Interrupção | Durante captura, receber chamada/interrupção de áudio | Estado pausa refletido; retomar somente por ação do usuário |
| Offline | Gravar sem rede; salvar; fechar/reabrir app e restaurar rede | Arquivo local preservado; login da conta original necessário; fila retoma sem duplicar |
| Falha local | Simular erro de persistência | Tela não descarta a sessão; botão de nova tentativa |
| Outra conta | Enquanto houver upload pendente de A, sair e entrar como B | Nenhuma memória de A exibida; áudio de A não enviado por B |
| Exclusão | Criar tarefa e lembrete de memória; apagar memória/fonte | Derivados removidos; notificação local cancelada após sincronização |
| Lembrete | Confirmar tarefa; definir horário futuro; permitir notificações e bloquear tela | Notificação genérica entregue pelo OS, sem texto da nota |
| Logout | Agendar lembrete, sair da conta | Agendamento local da conta anterior cancelado |
| Permissão negada | Negar notificações ao confirmar lembrete | Erro visível; tarefa preservada; sem declarar entrega |
| Limite STT | Enviar arquivo >24 MiB ou AAC bruto | Rejeição explícita; arquivo local preservado; não fingir transcrição |

## Estado da verificação externa

- Firebase CLI: falha de autenticação ao listar bancos; nenhum recurso cloud alterado.
- Docker: daemon indisponível mesmo fora do sandbox; migração e integração PostgreSQL não executadas nesta sessão.
- STT: contrato HTTP coberto por testes; nenhuma gravação enviada a provedor real nesta sessão.
- Android/iPhone: nenhum aparelho acessível foi validado. ADB não encontrado no PATH. A entrega de notificações, tela bloqueada e interrupções continua pendente.
