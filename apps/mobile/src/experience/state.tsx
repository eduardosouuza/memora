import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { z } from 'zod';
import { demoTasks, toggleTask, type DemoTask } from './model';

export type Appearance = 'system' | 'light' | 'dark';
export const DEFAULT_CAPTURE_WINDOW = { enabled: true, start: '08:00', end: '20:00', days: [0, 1, 2, 3, 4, 5, 6] as number[] };
const CaptureWindow = z.object({ enabled: z.boolean(), start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), days: z.array(z.number().int().min(0).max(6)).min(1) });
const Settings = z.object({ appearance: z.enum(['system', 'light', 'dark']), welcomed: z.boolean(), demo: z.boolean(), captureWindow: CaptureWindow.default(DEFAULT_CAPTURE_WINDOW) });
const KEY = 'memora.presentation.v1';
interface Experience {
  ready: boolean; welcomed: boolean; demo: boolean; appearance: Appearance; captureWindow: z.infer<typeof CaptureWindow>; storageError: boolean;
  favorites: string[]; tasks: DemoTask[];
  start: (demo: boolean) => void; setDemo: (demo: boolean) => void;
  setAppearance: (value: Appearance) => void; toggleFavorite: (id: string) => void;
  setCaptureWindow: (value: z.infer<typeof CaptureWindow>) => void;
  toggleDone: (id: string) => void; resetExamples: () => void;
}
const Context = createContext<Experience | null>(null);
export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<z.infer<typeof Settings>>({ appearance: 'system', welcomed: false, demo: false, captureWindow: DEFAULT_CAPTURE_WINDOW });
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [tasks, setTasks] = useState<DemoTask[]>(demoTasks.map((t) => ({ ...t })));
  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(KEY).then((raw) => {
      if (raw) { const parsed = Settings.safeParse(JSON.parse(raw)); if (mounted && parsed.success) setSettings(parsed.data); }
    }).catch(() => { if (mounted) setStorageError(true); }).finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => {
    if (!ready) return;
    // Only non-personal presentation preferences. No audio, questions, or memory content.
    void AsyncStorage.setItem(KEY, JSON.stringify(settings)).catch(() => setStorageError(true));
  }, [settings, ready]);
  function resetExamples() { setFavorites([]); setTasks(demoTasks.map((t) => ({ ...t }))); }
  return <Context.Provider value={{ ...settings, ready, storageError, favorites, tasks,
    start: (demo) => setSettings((s) => ({ ...s, welcomed: true, demo })),
    setDemo: (demo) => { resetExamples(); setSettings((s) => ({ ...s, demo })); },
    setAppearance: (appearance) => setSettings((s) => ({ ...s, appearance })),
    setCaptureWindow: (captureWindow) => setSettings((s) => ({ ...s, captureWindow })),
    toggleFavorite: (id) => setFavorites((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]),
    toggleDone: (id) => setTasks((items) => toggleTask(items, id)), resetExamples,
  }}>{children}</Context.Provider>;
}
export function useExperience(): Experience {
  const context = useContext(Context);
  if (!context) throw new Error('ExperienceProvider ausente');
  return context;
}
export function useAppearancePreference(): Appearance { return useContext(Context)?.appearance ?? 'system'; }
