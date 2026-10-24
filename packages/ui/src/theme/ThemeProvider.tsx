import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, useColorScheme, useWindowDimensions } from 'react-native';
import {
  elevation, motion, palette, radii, resolveDuration, spacing, touchTarget, typography,
  type ColorScheme, type ColorTokens, type MotionDuration,
} from '../tokens';

export type ThemePreference = 'system' | ColorScheme;

export interface Theme {
  scheme: ColorScheme;
  colors: ColorTokens;
  typography: typeof typography;
  spacing: typeof spacing;
  radii: typeof radii;
  elevation: typeof elevation;
  touchTarget: typeof touchTarget;
  motion: typeof motion;
  fontScale: number;
  reduceMotion: boolean;
  duration: (name: MotionDuration) => number;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children, preference = 'system' }: { children: ReactNode; preference?: ThemePreference }) {
  const system = useColorScheme();
  const { fontScale } = useWindowDimensions();
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => active && setReduceMotion(v)).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  const scheme: ColorScheme = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo<Theme>(
    () => ({
      scheme, colors: palette[scheme], typography, spacing, radii, elevation, touchTarget, motion,
      fontScale, reduceMotion, duration: (n) => resolveDuration(n, reduceMotion),
    }),
    [scheme, fontScale, reduceMotion],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const t = useContext(ThemeContext);
  if (!t) throw new Error('useTheme deve ser usado dentro de <ThemeProvider>');
  return t;
}
