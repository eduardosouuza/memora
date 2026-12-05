/** Synthetic examples, never mixed with the native upload queue or a user account. */
export type Category = 'Ideias' | 'Conversas' | 'Pessoal';
export interface DemoMemory {
  id: string;
  title: string;
  category: Category;
  date: string;
  duration: string;
  summary: string;
  quote: string;
  timestamp: string;
  tags: string[];
}
export const demoMemories: readonly DemoMemory[] = [
  { id: 'cafe', title: 'Um café, um livro e uma pausa', category: 'Pessoal', date: '24 out · 09:41', duration: '0:32', summary: 'Uma ideia simples para desacelerar: visitar o Café Aurora e levar um livro.', quote: 'Quero voltar ao Café Aurora no sábado de manhã. Vou levar o livro O Livro do Desassossego e deixar o celular na mochila.', timestamp: '00:08', tags: ['Café', 'Leitura', 'Fim de semana'] },
  { id: 'projeto', title: 'Uma ideia para o próximo projeto', category: 'Ideias', date: '24 out · 08:15', duration: '1:24', summary: 'Explorar um diário de pequenas descobertas, com uma foto e uma frase por dia.', quote: 'Tive uma ideia para o projeto: um diário de pequenas descobertas. Uma foto e uma frase por dia. Quero desenhar o primeiro esboço na segunda-feira.', timestamp: '00:19', tags: ['Projeto', 'Criatividade', 'Diário'] },
  { id: 'jantar', title: 'O jantar de domingo', category: 'Conversas', date: '23 out · 18:30', duration: '2:08', summary: 'Combinaram preparar um risoto de cogumelos para o jantar de domingo.', quote: 'Para o jantar de domingo, vamos fazer risoto de cogumelos. Eu fico de comprar o arroz arbóreo e os cogumelos no mercado.', timestamp: '00:42', tags: ['Jantar', 'Receita', 'Mercado'] },
  { id: 'viagem', title: 'Um lugar para conhecer', category: 'Pessoal', date: '23 out · 12:10', duration: '0:48', summary: 'Uma recomendação de passeio: visitar o Jardim Botânico e caminhar sem pressa.', quote: 'A sugestão de passeio foi o Jardim Botânico. Quero ir cedo para caminhar com calma e tirar algumas fotos.', timestamp: '00:12', tags: ['Passeio', 'Fotografia', 'Natureza'] },
];
export interface DemoTask { id: string; title: string; when: string; memoryId: string; done: boolean }
export const demoTasks: readonly DemoTask[] = [
  { id: 'mercado', title: 'Comprar ingredientes para o risoto', when: 'Sábado · sem horário', memoryId: 'jantar', done: false },
  { id: 'esbodo', title: 'Desenhar o primeiro esboço', when: 'Segunda-feira · sem horário', memoryId: 'projeto', done: false },
];
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
export function filterMemories(query: string, category: string, favorites: readonly string[], onlyFavorites: boolean): DemoMemory[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return demoMemories.filter((m) => (category === 'Todas' || m.category === category) && (!onlyFavorites || favorites.includes(m.id)) && terms.every((term) => normalize([m.title, m.summary, m.quote, ...m.tags].join(' ')).includes(term)));
}
const stopWords = new Set(['que', 'qual', 'quais', 'para', 'com', 'uma', 'uns', 'das', 'dos', 'foi', 'era', 'onde', 'sobre', 'tenho', 'meu', 'minha', 'como', 'por', 'vou', 'fazer']);
/** Local lexical lookup of synthetic quotes, not an LLM or semantic retrieval. */
export function findDemoSources(question: string): DemoMemory[] {
  const terms = [...new Set(normalize(question).split(/[^a-z0-9]+/).filter((s) => s.length > 2 && !stopWords.has(s)))];
  if (!terms.length) return [];
  return demoMemories.map((memory) => ({ memory, score: terms.filter((term) => normalize([memory.title, memory.quote, ...memory.tags].join(' ')).split(/[^a-z0-9]+/).includes(term)).length }))
    .filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 2).map((item) => item.memory);
}
export function toggleTask(tasks: readonly DemoTask[], id: string): DemoTask[] {
  return tasks.map((task) => task.id === id ? { ...task, done: !task.done } : task);
}
