import { defineConfig } from 'vitest/config';
// Testes de integração compartilham o mesmo banco: execução sequencial.
export default defineConfig({ test: { fileParallelism: false, include: ['src/**/*.test.ts'] } });
