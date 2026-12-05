import { describe, it, expect, vi } from 'vitest';
import { OpenAiSttProvider, createSttProvider } from './openai-stt';

describe('STT real (contrato HTTP, sem chamadas pagas)', () => {
  it('envia áudio e converte timestamps reais sem sintetizar trechos', async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ segments: [{ start: 1.25, end: 2.5, text: ' Comprar leite. ' }] }));
    const stt = new OpenAiSttProvider('test-only', http);
    expect(await stt.transcribe({ audio: new Uint8Array([1, 2]), mime: 'audio/m4a', locale: 'pt-BR' })).toEqual([{ startMs: 1250, endMs: 2500, text: 'Comprar leite.' }]);
    const form = http.mock.calls[0]![1]!.body as FormData;
    expect(form.get('model')).toBe('whisper-1');
    expect(form.get('timestamp_granularities[]')).toBe('segment');
    expect(form.get('language')).toBe('pt');
  });
  it('rejeita erros sem incluir corpo privado, formato e resposta inválidos', async () => {
    const input = { audio: new Uint8Array([1]), mime: 'audio/m4a', locale: 'pt-BR' };
    const http = vi.fn<typeof fetch>().mockResolvedValue(new Response('private content', { status: 429 }));
    await expect(new OpenAiSttProvider('test', http).transcribe(input)).rejects.toThrow('stt_http_429');
    http.mockResolvedValue(Response.json({ segments: [{ start: 2, end: 1, text: 'invalid' }] }));
    await expect(new OpenAiSttProvider('test', http).transcribe(input)).rejects.toThrow('stt_invalid_response');
    await expect(new OpenAiSttProvider('test', http).transcribe({ ...input, mime: 'audio/aac' })).rejects.toThrow('stt_unsupported_format');
    expect(() => createSttProvider({ NODE_ENV: 'production', STT_PROVIDER: 'mock' })).toThrow('mock_stt_forbidden');
    expect(() => createSttProvider({ NODE_ENV: 'test', STT_PROVIDER: 'openai' })).toThrow('stt_key_missing');
  });
});
