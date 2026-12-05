import { describe, expect, it } from 'vitest';
import { demoMemories, demoTasks, filterMemories, findDemoSources, toggleTask } from './model';

describe('biblioteca de demonstração', () => {
  it('encontra termos sem acento e sem diferença de caixa', () => {
    expect(filterMemories('CAFE', 'Todas', [], false).map((m) => m.id)).toEqual(['cafe']);
    expect(filterMemories('café livro', 'Todas', [], false).map((m) => m.id)).toEqual(['cafe']);
  });
  it('combina texto, categoria e favoritos sem inventar resultados', () => {
    expect(filterMemories('café', 'Ideias', ['cafe'], true)).toEqual([]);
    expect(filterMemories('', 'Todas', ['jantar'], true).map((m) => m.id)).toEqual(['jantar']);
    expect(filterMemories('', 'Todas', [], true)).toEqual([]);
  });
});
describe('fontes e tarefas de exemplo', () => {
  it('só retorna fontes existentes e citações literais', () => {
    const sources = findDemoSources('O que comprar para o risoto?');
    expect(sources.map((m) => m.id)).toEqual(['jantar']);
    expect(sources.every((m) => demoMemories.includes(m))).toBe(true);
  });
  it('não produz resposta quando não há evidência nos exemplos', () => {
    expect(findDemoSources('Qual a senha do banco?')).toEqual([]);
    expect(findDemoSources('o que é?')).toEqual([]);
    expect(findDemoSources('')).toEqual([]);
  });
  it('tarefas sempre apontam para memórias existentes', () => {
    for (const task of demoTasks) expect(demoMemories.some((m) => m.id === task.memoryId)).toBe(true);
  });
  it('conclui e reabre uma tarefa sem modificar o catálogo original', () => {
    const completed = toggleTask(demoTasks, 'mercado');
    expect(completed[0]?.done).toBe(true);
    expect(completed[1]).toEqual(demoTasks[1]);
    expect(demoTasks[0]?.done).toBe(false);
    expect(toggleTask(completed, 'mercado')).toEqual(demoTasks);
    expect(toggleTask(demoTasks, 'inexistente')).toEqual(demoTasks);
  });
});
