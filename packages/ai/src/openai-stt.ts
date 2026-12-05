import { z } from 'zod';
import type { Env } from '@memora/config';
import { MockSttProvider, type SttProvider } from './stt';

const Transcript = z.object({ segments: z.array(z.object({
  start: z.number().nonnegative().finite(), end: z.number().nonnegative().finite(), text: z.string().trim().max(10000),
}).refine((s) => s.end >= s.start)).max(10000) });
const extensions: Record<string, string> = { 'audio/m4a': 'm4a', 'audio/mp4': 'mp4', 'audio/wav': 'wav', 'audio/webm': 'webm' };

/** Server-only adapter. Provider errors never expose response bodies or audio. */
export class OpenAiSttProvider implements SttProvider {
  readonly id = 'openai-whisper';
  readonly version = '1';
  constructor(private readonly apiKey: string, private readonly http: typeof fetch = fetch) {
    if (!apiKey) throw new Error('stt_key_missing');
  }
  async transcribe(input: { audio: Uint8Array; mime: string; locale: string }) {
    if (!input.audio.length || input.audio.length > 24 * 1024 * 1024) throw new Error('stt_audio_size_limit');
    const ext = extensions[input.mime];
    if (!ext) throw new Error('stt_unsupported_format');
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(input.audio)], { type: input.mime }), `recording.${ext}`);
    form.append('model', 'whisper-1');
    form.append('response_format', 'verbose_json');
    form.append('timestamp_granularities[]', 'segment');
    form.append('language', input.locale.split('-')[0] ?? 'pt');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 120000);
    try {
      const response = await this.http('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${this.apiKey}` }, body: form, signal: ctrl.signal });
      if (!response.ok) throw new Error(`stt_http_${response.status}`);
      const result = Transcript.safeParse(await response.json());
      if (!result.success) throw new Error('stt_invalid_response');
      return result.data.segments.filter((s) => s.text.length > 0).map((s) => ({ startMs: Math.round(s.start * 1000), endMs: Math.round(s.end * 1000), text: s.text }));
    } catch (e) {
      if (e instanceof Error && /^stt_/.test(e.message)) throw e;
      throw new Error('stt_request_failed');
    } finally { clearTimeout(timer); }
  }
}

export function createSttProvider(env: Pick<Env, 'STT_PROVIDER' | 'NODE_ENV'> & { OPENAI_API_KEY?: string }): SttProvider {
  if (env.STT_PROVIDER === 'openai') return new OpenAiSttProvider(env.OPENAI_API_KEY ?? '');
  if (env.NODE_ENV === 'production') throw new Error('mock_stt_forbidden');
  return new MockSttProvider();
}
