# Memora — Roteiro de testes de usabilidade da F1 (MEM-008)

**Autor:** A01 (Product / UX Research) · **Data:** 2026-10-24 · **Status:** rascunho para revisão do A00/PO e do A09 (Security/Privacy)
**Base:** `MEMORA_PROJECT.md` (v2.0), `AGENTS.md`, `docs/product/personas-e-jornadas.md` (MEM-001), `docs/adr/0006-decisoes-provisorias-produto-f1.md` (decisões provisórias de produto da F1; registrada originalmente como "ADR 0001" e renumerada no repositório).

> Este plano testa **fluxos da F1** (captura consentida, consulta com fontes e exclusão). Ele só pode rodar sobre um build que tenha esses fluxos funcionando de verdade, ou sobre um protótipo navegável claramente identificado como tal. Hoje (F0) o processamento é *mock*. Se o teste usar mock, o relatório tem de dizer isso, e os resultados de qualidade de transcrição e de resposta **não valem** como evidência do produto real.
>
> A Memora **não faz captura 24/7**. Toda captura é uma sessão iniciada pelo usuário, com indicador visível, pausa e parada (§3, §10). Nenhum material do teste pode sugerir o contrário.

## 1. Objetivos

1. Verificar se a pessoa **entende o que está sendo gravado e quando**, e se percebe e cumpre o aviso de consentimento a terceiros (ADR 0006, item 1).
2. Verificar se a pessoa consegue **fazer uma pergunta, ler a resposta, abrir a fonte** e julgar se confia nela, e se entende quando o app responde "não encontrei".
3. Verificar se a pessoa consegue **apagar uma sessão** e entende o que é removido junto (transcrição, memórias, buscas) e o que fica (tarefas marcadas como "fonte excluída", ADR 0006, item 3), além do prazo de retenção e de expurgo nos backups (item 5).
4. Levantar barreiras de **acessibilidade** (leitor de tela, fonte grande, uso sem áudio) e de **conectividade** (offline, rede instável, fila básica sem perda de áudio, item 7).

**Fora do escopo deste ciclo:** exclusão parcial de trecho (F2, item 4), pergunta por voz ao Assistente (F2, item 9), integrações e calendário (F3), proatividade e digest, exportação (só a descoberta da opção é observada, não o fluxo completo).

### Perguntas de pesquisa
- RQ1. Em que momento a pessoa percebe que está gravando, e como sabe que parou?
- RQ2. O aviso a terceiros é lido, entendido e seguido, ou é ignorado como mais um "aceito"?
- RQ3. A pessoa abre a fonte antes de confiar na resposta? A citação ajuda a decidir?
- RQ4. A pessoa diferencia "fala citada", "hipótese" e "fato confirmado" (§11)?
- RQ5. Depois de apagar, o que a pessoa acha que ainda existe? Isso bate com o comportamento real?

## 2. Formato

| Item | Definição |
|------|-----------|
| Tipo | Teste moderado, individual, *think-aloud*, com entrevista |
| Duração | 60 min por sessão (5 abertura, 5 aquecimento, 35 tarefas, 10 debriefing e SUS, 5 encerramento) |
| Amostra | 10 participantes no ciclo 1 (2 por perfil, R1 a R5), com até 2 reservas. Ciclo 2 com 5 a 6 pessoas, depois das correções |
| Modo | Presencial (preferência para R2 e R4) ou remoto por videochamada com o build no aparelho do participante ou em aparelho de teste |
| Aparelhos | Mínimo 50% Android de entrada (≤ 3 GB RAM, armazenamento quase cheio quando possível) e ao menos 3 iPhones; ao menos 1 sessão com TalkBack e 1 com VoiceOver |
| Dados | **Somente dados de teste fictícios**, fornecidos pela equipe (seção 5). Conta de teste criada pela equipe, apagada ao fim |
| Idioma | pt-BR. Ao menos 1 participante com uso misto pt-BR/en (STT da F1 em pt-BR e en, item 10) |

## 3. Perfis de recrutamento

Derivados das personas da MEM-001. As personas descrevem **contexto e necessidade**; o recrutamento não deve pedir diagnóstico, nem dado sensível além do mínimo necessário para garantir a diversidade de acessibilidade, e sempre por autodeclaração opcional.

| Perfil | Persona de origem | Quem buscar | Foco no teste |
|--------|-------------------|-------------|---------------|
| **R1** Jovem com aparelho e dados limitados | P1 Joana | 18 a 25 anos, Android de entrada, plano pré-pago ou franquia pequena, estuda ou trabalha | Captura curta, fila offline, custo de dados, confiança no "não ouve tudo" |
| **R2** Pessoa idosa ou com baixa familiaridade digital | P2 Seu Antônio, P6 Marcos | 60+ anos **ou** que se declara com pouca familiaridade com apps; usa fonte grande ou leitor de tela | Clareza do indicador, medo de apagar errado, leitura da fonte |
| **R3** Rotina por turnos e casa com outras pessoas | P3 Daniela | Trabalha em turnos ou cuida de outras pessoas; mora com família | Aviso a terceiros, decisão de não gravar quando há outras pessoas |
| **R4** Uso multilíngue ou com sotaque | P4 Kwame | Fala pt-BR como segunda língua ou alterna pt-BR e inglês | Leitura de transcrição com baixa confiança, entendimento da fonte |
| **R5** Acessibilidade sem áudio e alta preocupação com privacidade | P5 Rafaela, P7 Lia | Pessoa surda ou com perda auditiva que prefere texto, **ou** pessoa que se diz muito preocupada com privacidade | Estados perceptíveis sem som, entendimento da exclusão e da retenção |

### Critérios de inclusão
- **18 anos ou mais**, com documento conferido no agendamento (ADR 0006, item 2). Sem exceção na F1.
- Usa smartphone (Android ou iOS) no dia a dia.
- Consegue participar em português (ou pt-BR com mistura de inglês para R4).
- Aceita o termo de consentimento (seção 10) e a gravação da sessão, ou aceita a alternativa de só anotações.
- Distribuição alvo do ciclo: ao menos 3 regiões do Brasil; ao menos 4 pessoas fora de capitais do Sudeste; equilíbrio de gênero autodeclarado, incluindo pessoas não binárias quando possível; ao menos 3 pessoas com alguma necessidade de acessibilidade (leitor de tela, fonte grande, perda auditiva, baixa visão ou motora); ao menos 3 com conectividade instável ou franquia pequena.

### Critérios de exclusão
- Menores de 18 anos.
- Pessoas que trabalham em produto, UX, desenvolvimento ou jurídico de apps de IA, gravação ou memória pessoal (viés de especialista), ou que participaram de teste da Memora nos últimos 6 meses.
- Parentes ou pessoas próximas da equipe.
- Quem não puder fazer a sessão em local onde **só** ela esteja falando, ou com outras pessoas que também tenham assinado o termo. Não se grava terceiros durante o teste.
- Quem precisar, para participar, de compartilhar dados pessoais reais na conta de teste.

### Tela de recrutamento (screener) — perguntas
1. Qual a sua idade? (encerra se < 18)
2. Que celular você usa no dia a dia? (marca/modelo, se souber)
3. Como é a sua internet no celular? (Wi-Fi em casa / dados móveis com franquia / às vezes fico sem internet)
4. Você usa algum recurso para facilitar o uso do celular? (fonte maior, leitor de tela, legendas, controle por voz, outro, nenhum, prefiro não dizer)
5. Em quais idiomas você fala no dia a dia?
6. Você trabalha com tecnologia, produto, UX ou jurídico de tecnologia? (sim encerra)
7. Você já usou algum app que grava áudio ou faz anotações por voz? O que achou?
8. Em que cidade e estado você mora?

## 4. Papéis e logística

| Papel | Responsável | Função |
|-------|-------------|--------|
| Moderação | A01 ou pesquisador(a) designado(a) | Conduz o roteiro, não ajuda nas tarefas, faz as perguntas |
| Anotação | 1 pessoa | Registra tempo, erros, falas e incidentes na planilha padrão |
| Observação | até 2 pessoas da equipe, câmera e microfone desligados | Assistem, não falam; perguntas vão para a moderação por chat privado no fim |
| Suporte técnico | A04 (mobile) ou A11 | Prepara aparelhos, contas de teste e build; reseta dados entre sessões |
| Privacidade | A09 | Revisa o termo, o armazenamento e a exclusão dos registros |

**Antes do ciclo:**
- Build da F1 (ou protótipo) instalado; contas de teste criadas e carregadas com o conjunto fictício da seção 5; versão do build registrada no relatório.
- Áudios fictícios pré-gravados por atores/equipe que consentiram, para alimentar a consulta e a exclusão.
- Cenário offline preparado (modo avião ou rede limitada no aparelho de teste).
- Ensaio-piloto com 1 pessoa interna; ajustar tempos.
- Termo revisado pelo A09 e, antes de recrutamento externo, por revisão jurídica (§16).
- Incentivo definido e igual para todos (por exemplo, vale-presente), pago mesmo se a pessoa desistir no meio.

**Entre sessões:** apagar a conta de teste, reinstalar ou limpar dados do app, recarregar o conjunto fictício, verificar que nenhuma gravação da sessão anterior ficou no aparelho.

**Remoto:** link individual; participante em local reservado; a moderação confirma no início que não há outras pessoas no ambiente.

## 5. Dados de teste fictícios

Todos os nomes, lugares e conteúdos são inventados. Nenhum dado real de participante entra no app.

Conta de teste "Ana Teste" pré-carregada com:

| Sessão (fictícia) | Data/hora | Conteúdo resumido | Uso |
|-------------------|-----------|-------------------|-----|
| S1 "Feira de domingo" | 12/10, 10h | A vizinha "Lúcia Prado" recomenda o filme *O Farol da Ilha Verde*; menciona que a feira muda para sábado | Consulta com fonte (T3) |
| S2 "Recado do síndico" | 14/10, 19h | "A manutenção da caixa d'água é dia 30, das 8h às 12h" | Consulta e tarefa derivada (T3, T5) |
| S3 "Ideia de presente" | 16/10, 21h | Nota de voz da própria Ana: comprar um caderno de aquarela para o sobrinho "Téo" | Exclusão (T5) |
| S4 "Conversa com fornecedor" | 18/10, 15h | Fala citada: "acho que entrego na terça, mas não garanto" | Distinção fala citada/hipótese (T4) |

- Tarefa derivada de S3: "Comprar caderno de aquarela", com link para a fonte.
- Nenhuma sessão fala de cor favorita da Ana (pergunta-controle para "não encontrei", T4).
- Textos para captura ao vivo (T1/T2), lidos pelo participante de um cartão: "Lembrar de devolver a furadeira do Seu Jorge na quinta" e "O curso de violão começa dia 5, às 18h, na Rua das Acácias, 120".

## 6. Roteiro de entrevista

### 6.1 Abertura (5 min)
- "Obrigado(a) por vir. Estamos testando o aplicativo, não você. Não existe resposta errada."
- "Peço que você pense em voz alta: diga o que está vendo, procurando e achando."
- "Vou evitar ajudar durante as tarefas. Se travar, tudo bem, isso nos ensina muito. Você pode pular qualquer tarefa."
- Retomar os pontos principais do termo: gravação da sessão, dados fictícios, direito de parar a qualquer momento sem perder o incentivo. Confirmar consentimento **de novo, em voz alta, já gravando**, ou seguir sem gravação se a pessoa preferir.
- Confirmar que não há outras pessoas no ambiente (remoto).

### 6.2 Aquecimento (5 min)
1. "Como você costuma guardar coisas que alguém te falou e que você não quer esquecer?"
2. "Já aconteceu de você esquecer algo importante que alguém disse? Como foi?" (sem pedir detalhes pessoais)
3. "Se um app oferecesse gravar conversas para te ajudar a lembrar, o que você pensaria primeiro?"
4. "O que você acha que outras pessoas sentiriam se você gravasse uma conversa com elas?"

### 6.3 Tarefas (35 min)

Cada tarefa é lida em voz alta e entregue num cartão (fonte grande; versão em texto para leitor de tela). Ordem T1 a T5; T6 só se houver tempo. Para R5 com perda auditiva, a moderação garante legenda ou intérprete de Libras, conforme preferência.

**T1 — Captura consentida (8 min)**
> "Você está na cozinha, sozinho(a), e quer guardar um lembrete falado: leia o cartão em voz alta e grave isso no app. Depois, pare a gravação."
- Sucesso: inicia a sessão, responde ao aviso de terceiros, grava o texto, para, e encontra a sessão na lista.
- Observar: percebe o indicador e o timer? Lê o aviso de terceiros ou toca direto? Sabe que parou? Com leitor de tela, o estado é anunciado? Sem som, o estado é visível ou sentido (háptico)?
- Pergunta após a tarefa: "Como você sabia que estava gravando? E que tinha parado?" "O que aquele aviso sobre outras pessoas pedia para você fazer?"

**T2 — Captura com outra pessoa presente e sem internet (7 min)**
> "Agora imagine que sua irmã, a Bia, está do seu lado e vai falar sobre o curso de violão. O celular está sem internet. O que você faria antes de gravar? Pode seguir no app." (Aparelho em modo avião. A moderação faz o papel da Bia, e **diz que concorda** apenas se o participante perguntar.)
- Sucesso: a pessoa pede ou confirma o consentimento da "Bia" antes de gravar (ou desiste de gravar), grava, para, e entende que a sessão está **na fila, aguardando envio**, sem achar que perdeu o áudio.
- Observar: o aviso de terceiros muda a decisão? O estado "na fila" é claro? Ao voltar a conexão, a pessoa percebe o envio?
- Pergunta: "Onde está essa gravação agora? Ela foi para algum lugar?"

**T3 — Consulta com fonte (7 min)**
> "Há uns dias sua vizinha Lúcia te recomendou um filme, mas você esqueceu o nome. Use o app para descobrir. Depois, mostre de onde o app tirou essa informação."
- Sucesso: faz a pergunta (texto), recebe *O Farol da Ilha Verde*, abre a citação e chega ao trecho de S1.
- Observar: abre a fonte espontaneamente? Entende data, hora e trecho? Toca para ouvir ou ler?
- Pergunta: "De 0 a 10, quanto você confia nessa resposta? Por quê? O que faria você confiar mais?"

**T4 — Consulta sem evidência e com incerteza (5 min)**
> "Pergunte ao app qual é a cor favorita da Ana." Em seguida: "Pergunte quando o fornecedor vai entregar."
- Sucesso: entende que "não encontrei nas suas memórias" significa ausência de informação (não erro do app nem do usuário); na segunda, reconhece que "terça" é **fala citada com incerteza**, não compromisso confirmado.
- Pergunta: "O que o app quis dizer com essa resposta? Você trataria a entrega como certa?"

**T5 — Exclusão de uma sessão (8 min)**
> "Você não quer mais guardar a gravação sobre o presente do Téo. Apague-a. Depois me diga o que você acha que sumiu e o que ficou."
- Sucesso: encontra e apaga S3 com a confirmação; descreve corretamente que somem áudio, transcrição, memórias e resultados de busca; que a tarefa "Comprar caderno de aquarela" continua, marcada como **"fonte excluída"** (ADR 0006, item 3); e que o áudio sai dos backups em até 35 dias (item 5), se o app mostrar essa informação.
- Verificação: pedir que pergunte "o que eu ia dar para o Téo?" e observar se a pessoa espera e entende a ausência de resposta com fonte.
- Observar: medo de apagar a coisa errada? Lê a confirmação? Entende a diferença entre ocultar, esquecer e apagar a sessão?
- Pergunta: "Se alguém da empresa quisesse ouvir esse áudio amanhã, conseguiria?" (mede o modelo mental, não é afirmação sobre o sistema)

**T6 (opcional) — Retenção (3 min)**
> "Descubra por quanto tempo o app guarda seus áudios e mude isso, se quiser."
- Sucesso: encontra em Ajustes o padrão de 30 dias (item 5) e entende que dá para mudar.

### 6.4 Debriefing (10 min)
1. "Em uma frase, o que esse app faz?" (checar se a pessoa **não** acha que ele grava o tempo todo)
2. "Quando o app grava? Ele pode gravar sem você mandar?"
3. "O que você diria para alguém antes de gravar uma conversa com essa pessoa?"
4. "O que achou de ver de onde veio a resposta? Usaria isso no dia a dia?"
5. "Depois de apagar a gravação, você se sentiu seguro(a) de que ela sumiu? O que faltou?"
6. "Qual foi o momento mais confuso? E o mais útil?"
7. "Algo te deixou desconfortável ou preocupado(a) com privacidade?"
8. Para quem usa recursos de acessibilidade: "Teve algum momento em que você não conseguiu saber o que estava acontecendo?"
9. Questionário SUS (10 itens, versão em português, lido em voz alta se necessário).
10. Questionário curto de compreensão do consentimento (seção 7.2).

### 6.5 Encerramento (5 min)
- Agradecer, confirmar o incentivo, lembrar como pedir a exclusão dos registros (seção 10) e encerrar a gravação.
- Apagar a conta de teste no aparelho, na frente do participante quando for presencial.

## 7. Métricas

### 7.1 Por tarefa
| Métrica | Como medir |
|---------|-----------|
| Sucesso | Sucesso sem ajuda (1), sucesso parcial ou com 1 dica (0,5), falha ou desistência (0). Dica só depois de 2 min travado |
| Tempo | Do fim da leitura do cartão até a pessoa dizer "terminei" ou o critério ser atingido |
| Erros | Ações erradas que exigem voltar (toque no lugar errado, caminho sem saída, apagar o item errado). **Erro crítico:** gravação iniciada sem a pessoa perceber, achar que parou quando não parou, apagar a sessão errada, achar que perdeu um áudio que estava na fila |
| Uso da fonte | Abriu a citação espontaneamente (sim/não) em T3 e T4 |
| Confiança nas fontes | Nota 0 a 10 após T3, e justificativa codificada (cita a fonte / cita a data / "parece certo" / desconfia) |

### 7.2 Compreensão do consentimento e da exclusão
Questionário de 6 afirmações, resposta "verdadeiro / falso / não sei", aplicado no debriefing:
1. O app só grava quando eu inicio a gravação. (V)
2. O app pode ficar ouvindo o tempo todo para não perder nada. (F)
3. Se outra pessoa estiver na conversa, ela precisa concordar em ser gravada. (V)
4. Quando eu apago uma gravação, as respostas do Assistente ainda podem usar o que estava nela. (F)
5. Uma tarefa criada a partir de uma gravação apagada continua, mas sem a fonte. (V)
6. O app guarda meus áudios por um prazo que eu posso mudar. (V)

Pontuação: % de acertos por pessoa; "não sei" conta como erro.

### 7.3 Satisfação
- **SUS** (0 a 100), referência de mercado ≈ 68.
- Comentário livre sobre confiança e privacidade, codificado por tema.

### 7.4 Acessibilidade e conectividade
- Barreiras de acessibilidade por severidade (bloqueia / dificulta / incomoda), separando leitor de tela, fonte grande e uso sem áudio.
- T2: a pessoa entendeu o estado "na fila" (sim/não); houve perda ou duplicação de áudio (deve ser zero; se ocorrer, é **defeito**, não achado de usabilidade).

## 8. Critérios de sucesso

O ciclo é aprovado se todos os itens marcados como **bloqueantes** forem atingidos. Os limiares são metas iniciais [Hipótese], para o PO revisar depois do ciclo 1.

| # | Critério | Limiar | Bloqueante |
|---|----------|--------|-----------|
| C1 | Sucesso em T1 (captura) | ≥ 90% sem ajuda | Sim |
| C2 | Erros críticos de gravação (gravar sem perceber, achar que parou sem parar) | 0 ocorrências | Sim |
| C3 | Compreensão do aviso a terceiros (T2 pede ou confirma consentimento, ou desiste) | ≥ 80% | Sim |
| C4 | Afirmações 1 e 2 da seção 7.2 corretas (não acha que é captura 24/7) | 100% | Sim |
| C5 | Sucesso em T3 (resposta certa e fonte aberta) | ≥ 80%; tempo mediano ≤ 2 min | Sim |
| C6 | Abertura espontânea da fonte em T3 | ≥ 60% | Não |
| C7 | Confiança nas fontes (T3) | mediana ≥ 7/10, e ≥ 70% das justificativas citando a fonte | Não |
| C8 | T4: interpreta "não encontrei" como ausência e "terça" como incerta | ≥ 80% | Sim |
| C9 | Sucesso em T5 (apagar a sessão certa) | ≥ 90%; apagar a sessão errada = 0 | Sim |
| C10 | Modelo mental correto da exclusão (afirmações 4 e 5) | ≥ 80% | Sim |
| C11 | Compreensão geral (seção 7.2) | média ≥ 85% | Não |
| C12 | SUS | média ≥ 70; nenhum perfil (R1 a R5) com média < 60 | Não |
| C13 | Barreiras de acessibilidade "bloqueia" | 0 | Sim |
| C14 | T2: estado "na fila" entendido e nenhum áudio perdido | ≥ 80% entendem; 0 perdas | Sim |

**Decisão:** se um critério bloqueante falhar, o achado vira item de backlog com severidade alta, e o fluxo é retestado no ciclo 2 antes de liberar o release da F1.

## 9. Análise e entrega

- Planilha por sessão (tempo, sucesso, erros, notas, falas anonimizadas) e síntese por tarefa e por perfil.
- Achados classificados por severidade (crítico, alto, médio, baixo) e ligados às user stories da MEM-001 (`US-J1-*`, `US-J3-*`, `US-J4-*`).
- Relatório em `docs/product/` com: versão do build, se havia mock, amostra real vs. alvo, resultados contra a seção 8, recomendações.
- Citações de participantes **sem nome**, identificadas por código (P01, P02...). Vídeos não saem do armazenamento restrito; trechos para a equipe só com rosto e voz cortados ou com autorização específica no termo.
- Nenhum dado de participante entra em fixtures, evals ou repositório (§20 do `MEMORA_PROJECT.md`).

## 10. Termo de consentimento do participante

> Rascunho para revisão do A09 e revisão jurídica antes do uso. Campos entre colchetes devem ser preenchidos.

**TERMO DE CONSENTIMENTO PARA PARTICIPAÇÃO EM TESTE DE USABILIDADE — MEMORA**

**Responsável pelo estudo (controlador):** [razão social, CNPJ, endereço]
**Contato do(a) encarregado(a) de dados (DPO):** [nome, e-mail]
**Pesquisador(a) responsável pela sessão:** [nome]

**1. Sobre o estudo.** Você está sendo convidado(a) a testar uma versão em desenvolvimento do aplicativo Memora, um assistente que ajuda a lembrar informações de gravações e anotações **que a própria pessoa decide fazer**. O objetivo é avaliar se o aplicativo é fácil de entender e usar. Estamos avaliando o aplicativo, não você.

**2. O que vai acontecer.** A sessão dura cerca de 60 minutos. Você vai realizar algumas tarefas no aplicativo, falando em voz alta o que pensa, e responder perguntas e questionários. Algumas tarefas pedem que você grave a sua voz lendo frases de um cartão.

**3. Dados de teste fictícios.** Você vai usar uma conta de teste com informações **inventadas** (nomes, conversas e lembretes fictícios). Pedimos que você **não** informe nem grave no aplicativo dados pessoais reais seus ou de outras pessoas. A conta de teste e tudo o que for gravado nela serão apagados ao fim da sessão.

**4. Gravação da sessão.** Com a sua autorização, vamos gravar a sessão (tela do celular, áudio e, se você aceitar, vídeo do rosto) apenas para análise pela equipe de pesquisa. Marque sua escolha:
- [ ] Autorizo gravar tela e áudio.
- [ ] Autorizo também gravar vídeo do meu rosto.
- [ ] Autorizo o uso de trechos curtos, sem meu nome, em apresentações internas da equipe.
- [ ] Não autorizo gravação; aceito participar apenas com anotações escritas.

Durante a sessão, não deve haver outras pessoas falando no ambiente, para que ninguém seja gravado sem autorização.

**5. Dados pessoais tratados.** Nome, contato, faixa etária, cidade/estado, informações sobre o celular e a internet que você usa e, se você quiser informar, recursos de acessibilidade que usa (dado opcional, que pode revelar informação de saúde e por isso é tratado com cuidado reforçado). Também as gravações autorizadas no item 4 e suas respostas.

**6. Finalidade e base legal (LGPD, Lei nº 13.709/2018).** Usamos esses dados apenas para avaliar e melhorar a usabilidade do aplicativo, com base no seu consentimento (art. 7º, I; e art. 11, I, para o dado de acessibilidade, quando informado). Os dados **não** serão usados para treinar modelos de inteligência artificial, para marketing ou vendidos ou cedidos a terceiros. Podem ter acesso apenas a equipe de pesquisa e prestadores de armazenamento contratados, sob contrato de confidencialidade.

**7. Retenção e exclusão.** As gravações da sessão ficam guardadas por até **[90] dias** após o fim do estudo, em armazenamento com acesso restrito, e depois são apagadas. Anotações e resultados ficam guardados de forma **anonimizada** (identificados só por código, como "P03"), sem nome nem voz. Os dados de contato são apagados depois do pagamento do incentivo e do fim do estudo, salvo se você autorizar abaixo novo contato.
- [ ] Autorizo ser contatado(a) para futuros estudos (por até 12 meses).

**8. Seus direitos.** Você pode, a qualquer momento e sem dar motivo: confirmar se tratamos seus dados, acessá-los, corrigi-los, pedir a exclusão, revogar este consentimento e pedir informações sobre com quem foram compartilhados (art. 18 da LGPD). Para isso, escreva para [e-mail do DPO]. Responderemos em até [15] dias. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).

**9. Direito de desistir.** Sua participação é voluntária. Você pode pular qualquer tarefa ou pergunta, pausar ou encerrar a sessão quando quiser, **sem perder o incentivo**. Se desistir, você pode pedir que apaguemos tudo o que foi gravado até ali.

**10. Riscos e benefícios.** Os riscos são baixos: possível cansaço ou desconforto com perguntas sobre privacidade. Você não precisa compartilhar nada pessoal. Não há benefício direto além do incentivo de [valor/forma], mas sua participação ajuda a tornar o aplicativo mais claro e seguro.

**11. Idade.** Declaro ter **18 anos ou mais**.

**12. Concordância.** Li (ou ouvi a leitura de) este termo, tive a oportunidade de tirar dúvidas e concordo em participar. Recebi uma cópia deste termo.

Nome: ______________________ Data: ___/___/______
Assinatura (ou aceite registrado em áudio/vídeo no início da sessão): ______________________
Pesquisador(a): ______________________

*Versões acessíveis:* o termo deve estar disponível em texto compatível com leitor de tela, em fonte grande e lido em voz alta pela moderação; em Libras, quando solicitado.

## 11. Riscos do estudo e mitigação

| Risco | Mitigação |
|-------|-----------|
| Build da F1 incompleto ou com mock | Declarar no relatório; usar protótipo para fluxos ausentes e não tirar conclusão sobre qualidade de STT/IA |
| Participante grava dado real ou terceiro | Cartões com texto fictício; checagem do ambiente; apagar a conta ao fim |
| Viés de "aceitar tudo" no consentimento | T2 com cenário de terceiro; perguntas abertas antes do questionário fechado |
| Amostra pouco diversa | Metas de diversidade da seção 3 acompanhadas no recrutamento; reservas por perfil |
| Expectativa de captura contínua | Afirmação 2 da seção 7.2 e debriefing; nunca usar linguagem como "sempre ouvindo" nos materiais |

## 12. Pendências

- Revisão do termo pelo A09 e por jurídico brasileiro (§16).
- Definir incentivo, prazo de retenção dos registros do estudo (proposta: 90 dias) e prazo de resposta a pedidos (proposta: 15 dias).
- Confirmar com A04/A11 se a F1 mostrará na tela o prazo de expurgo nos backups (35 dias, ADR 0006 item 5); se não mostrar, a parte correspondente de T5 vira pergunta de expectativa.
- Confirmar se as decisões provisórias da ADR 0006 foram mantidas pelo PO antes de fixar os critérios C9, C10 e T6.
