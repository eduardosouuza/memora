import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import { ThemeProvider, type ThemePreference } from '../theme/ThemeProvider';

export function renderWithTheme(ui: ReactElement, preference: ThemePreference = 'light') {
  return render(ui, { wrapper: ({ children }) => <ThemeProvider preference={preference}>{children}</ThemeProvider> });
}

/** Lê o estilo achatado de um host element (Pressable já resolve style função). */
export function flatStyle(el: { props: { style?: unknown } }): Record<string, unknown> {
  return (StyleSheet.flatten(el.props.style as never) ?? {}) as Record<string, unknown>;
}

export function minTouch(el: { props: { style?: unknown } }): number {
  const s = flatStyle(el);
  return Math.min(Number(s.minHeight ?? s.height ?? 0), Number(s.minWidth ?? s.width ?? Infinity));
}
