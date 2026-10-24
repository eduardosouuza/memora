import type { ProviderMeta } from './providers';

/** Interface substituível de STT. */
export interface SttProvider extends ProviderMeta {
  transcribe(input: { audio: Uint8Array; mime: string; locale: string }): Promise<
    { startMs: number; endMs: number; text: string }[]
  >;
}

/**
 * STT MOCK — NÃO transcreve áudio. Interpreta os bytes enviados como texto UTF-8 (em dev, o
 * "áudio" enviado ao storage é um arquivo de texto) e divide em frases com timestamps sintéticos.
 */
export class MockSttProvider implements SttProvider {
  readonly id = 'mock';
  readonly version = '1';
  async transcribe(input: { audio: Uint8Array }) {
    const sentences = new TextDecoder('utf-8', { fatal: false })
      .decode(input.audio)
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    let t = 0;
    return sentences.map((text) => {
      const startMs = t;
      t += Math.max(500, text.length * 60);
      return { startMs, endMs: t, text };
    });
  }
}
