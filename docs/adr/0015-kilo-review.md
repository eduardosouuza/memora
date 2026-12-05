# Revisão pelo Kilo — F1 da conta

Data: 2026-10-27. Revisões executadas pelo CLI instalado `kilo run`, com o provedor já configurado (`kilo-auto/free`). Codex implementou; Kilo recebeu instrução de somente leitura, sem acesso a `.env` ou segredos e sem deploy.

## Primeira rodada: arquitetura

Kilo leu os contratos, repositório, API, worker, autenticação e mobile. Pontos incorporados:

- Recuperação de falha de enfileiramento: restaurar estado de upload quando Redis falhar antes do processamento.
- Preservar referência ao objeto se a exclusão S3 falhar: excluir objeto antes do banco e permitir nova tentativa.
- Publicar segmentos e memórias atomicamente; proteger contra reentrega e exclusão concorrente.
- Descartar respostas atrasadas e estados de outra conta; manter gravações vinculadas ao proprietário original.

## Segunda rodada: código implementado

Achados confirmados e corrigidos:

1. `InMemoryRepository.deleteMemory` removia fonte textual ainda usada por outra memória. Agora só remove fonte órfã, com regressão compartilhada pela suíte dos dois repositórios.
2. `PostgresRepository.createNote` não registrava o consentimento da escrita da nota como o repositório de teste. Agora cria `consents` com `note-v1` dentro da mesma transação.
3. Retry de captura falha podia devolver status `failed` mesmo após reenfileirar. Agora transiciona para `queued`, restaura `failed` em erro e permite retry de job finalizado.
4. Cancelar todos os lembretes ao montar a sessão causava perda em falha de rede. Isso já havia sido corrigido durante a revisão: reconciliação sem lista preserva a conta atual. Testes verificam retenção offline, logout e troca durante agendamento.

Achados examinados e não confirmados:

- A ordem da FK `(memory_id,user_id) → memories(id,user_id)` está correta. O índice único `(user_id,memory_id)` atende consultas de igualdade nos dois campos; não foi criada uma duplicação sem evidência de necessidade.
- `raw[index]?.text.includes(...)` usa encadeamento opcional; não acessa `text` quando o segmento não existe. Adicionado teste demonstrando descarte de índice fora do intervalo sem publicação de memória.
- `serial = next.catch(...)` não deixa a próxima chamada órfã; permite que a cadeia continue após falha. Mantida a fila serial de operações nativas.

Limitações reconhecidas: busca de memória por ID ainda hidrata a lista do usuário; citações podem produzir várias leituras de segmentos; PostgreSQL real não validado sem daemon Docker; ausência de credenciais/aparelho impede aceite real de STT e notificações. A revisão do Kilo não substitui essas verificações.
