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
    const text = new TextDecoder('utf-8', { fatal: true }).decode(input.audio);
    if ([...text].some((ch) => { const cp = ch.codePointAt(0)!; return (cp >= 0x00 && cp <= 0x08) || cp === 0x0b || cp === 0x0c || (cp >= 0x0e && cp <= 0x1f); })) throw new Error('mock_stt_requires_text_fixture');
    const sentences = text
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
