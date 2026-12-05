import { useEffect } from 'react';
import { AppState } from 'react-native';
import { onSessionTokenChange } from '../auth/session';
import { uploadQueue } from './native';

/** Resume persisted uploads whenever the app is open, including outside Capture. */
export function UploadLifecycle() {
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const kick = async () => {
      clearTimeout(timer);
      const result = await uploadQueue.process().catch(() => 'offline' as const);
      if (!live || result === 'auth_required') return;
      const wake = uploadQueue.nextWakeAt();
      if (wake !== null) timer = setTimeout(() => { void kick(); }, Math.max(result === 'offline' ? 15000 : 1000, wake - Date.now()));
    };
    void kick();
    const off = onSessionTokenChange(() => { void kick(); });
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') void kick(); });
    return () => { live = false; clearTimeout(timer); off(); sub.remove(); };
  }, []);
  return null;
}
