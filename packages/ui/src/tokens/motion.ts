export const motion = {
  duration: { instant: 0, fast: 150, normal: 250, slow: 400, slower: 500 },
  easing: {
    standard: 'cubic-bezier(0.4, 0, 0.2, 1)',
    decelerate: 'cubic-bezier(0, 0, 0.2, 1)',
    accelerate: 'cubic-bezier(0.4, 0, 1, 1)',
    sharp: 'cubic-bezier(0.4, 0, 0.6, 1)',
  },
  /** Toasts ficam visíveis tempo suficiente para leitura e leitores de tela. */
  toastDuration: 5000,
} as const;

export type MotionDuration = keyof typeof motion.duration;

/** Com "Reduzir movimento" ativo, animações não essenciais viram instantâneas. */
export function resolveDuration(name: MotionDuration, reduceMotion: boolean): number {
  return reduceMotion ? 0 : motion.duration[name];
}
