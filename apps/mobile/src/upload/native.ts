import AsyncStorage from '@react-native-async-storage/async-storage';
import { CryptoDigestAlgorithm, digest } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { getSessionToken, getSessionUserId } from '../auth/session';
import { createCapturesApi } from './capturesApi';
import { UploadQueue, type LocalFiles, type QueueItem, type QueueStore } from './queue';

const KEY = 'memora.uploadQueue.v1';
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

/** Persistência só de metadados (sem conteúdo do áudio). */
const store: QueueStore = {
  async load() {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as QueueItem[]) : [];
    } catch {
      return [];
    }
  },
  async save(items) {
    await AsyncStorage.setItem(KEY, JSON.stringify(items));
  },
};

const files: LocalFiles = {
  async stat(uri) {
    const f = new File(uri);
    return { exists: f.exists, sizeBytes: f.exists ? f.size : 0 };
  },
  async sha256Hex(uri) {
    // F1: lê o arquivo inteiro em memória (≤ 60 min AAC ≈ 60 MB). Streaming fica para depois (ver ADR 0008).
    const buf = await digest(CryptoDigestAlgorithm.SHA256, await new File(uri).bytes());
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  },
  async put(uri, url, mime) {
    try {
      const r = await new File(uri).upload(url, { httpMethod: 'PUT', mimeType: mime, headers: { 'Content-Type': mime } });
      return r.status;
    } catch {
      return 0;
    }
  },
  async remove(uri) {
    const f = new File(uri);
    if (f.exists) f.delete();
  },
};

/** Considera online se o healthcheck público responde em até 5 s. */
async function isOnline(): Promise<boolean> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 5_000);
  try {
    const r = await fetch(`${API_URL.replace(/\/$/, '')}/v1/health`, { signal: ctrl.signal });
    return r.ok || r.status === 503;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

/** Move a gravação do cache (que o SO pode limpar) para o diretório de documentos do app. */
export function persistRecording(tmpUri: string, localId: string): string {
  const dir = new Directory(Paths.document, 'recordings');
  if (!dir.exists) dir.create({ intermediates: true });
  const src = new File(tmpUri);
  const dest = new File(dir, `${localId}.${src.extension.replace(/^\./, '') || 'm4a'}`);
  src.move(dest);
  return dest.uri;
}

export const uploadQueue = new UploadQueue({
  store,
  files,
  api: createCapturesApi(API_URL, getSessionToken),
  getUserId: getSessionUserId,
  apiForUser: (ownerId) => createCapturesApi(API_URL, () => getSessionToken(ownerId)),
  now: Date.now,
  isOnline,
});
