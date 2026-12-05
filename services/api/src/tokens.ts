// Tokens de injeção explícitos (não dependemos de emitDecoratorMetadata nos testes com Vitest/esbuild).
export const ENV = Symbol('ENV');
export const REPO = Symbol('REPO');
export const QUEUE = Symbol('QUEUE');
export const STORAGE = Symbol('STORAGE');
export const VERIFIER = Symbol('VERIFIER');
export const PROBES = Symbol('PROBES');
export const SEARCH = Symbol('SEARCH');
