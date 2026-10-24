import { defineConfig } from 'vitest/config';

// Apenas testes puros (tokens/contraste); não importam react-native.
export default defineConfig({ test: { include: ['src/**/*.test.ts'], environment: 'node' } });
