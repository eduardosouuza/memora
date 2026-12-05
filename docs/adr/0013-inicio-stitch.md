# 0013 — Início baseado no Stitch

Data: 2026-10-25

Referência: projeto Stitch `13928994527518256366`, tela `91f2cfc824c2493da55c010db090e14c` (Início — Visão Geral e Resumo Diário). HTML e screenshot consultados pelo conector.

O Início adota cabeçalho fixo com marca, atalhos horizontais, resumo em linhas compactas, cartão de revisão, tarefas e feed de memórias com favoritos. Usa os tokens existentes, respeitando a preferência claro/escuro; o tema escuro reproduz a direção Obsidian da referência. A marca vetorial existente substitui a imagem quebrada da referência. O cabeçalho ocupa espaço próprio para evitar a sobreposição da saudação vista no screenshot do Stitch.

Os dados continuam sendo os exemplos já existentes, com indicação explícita. Resumo e tarefas abrem a memória de origem; concluir/reabrir tarefas e favoritos usam o estado compartilhado. O cartão de revisão abre tarefas existentes, sem simular aprovação ou criação remota. Não reproduzir alegações não implementadas do desenho: núcleo local de IA, inferência 98%, sincronização, vetorização, Zero Cloud e criptografia integral. Sem demonstração, mostrar estados vazios e acesso à captura.

Validação: lint e typecheck mobile aprovados; 35 testes existentes aprovados (Vitest fora do sandbox após bloqueio de acesso); Expo web exportado em `apps/mobile/dist-stitch-home` com 924 módulos. Inspeção visual local bloqueada: Computer Use retornou inventário sem apps/browsers e erro de conexão ao native pipe. Sem testes em dispositivos ou validação de leitores de tela.
