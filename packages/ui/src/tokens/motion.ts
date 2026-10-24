export const motion = {
  duration: { instant: 0, fast: 150, normal: 250, slow: 400 },
  /** Toasts ficam visíveis tempo suficiente para leitura e leitores de tela. */
  toastDuration: 5000,
} as const;

export type MotionDuration = keyof typeof motion.duration;

/** Com "Reduzir movimento" ativo, animações não essenciais viram instantâneas. */
export function resolveDuration(name: MotionDuration, reduceMotion: boolean): number {
  return reduceMotion ? 0 : motion.duration[name];
}
