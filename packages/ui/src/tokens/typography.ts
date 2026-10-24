export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'label' | 'caption';

export interface TypographyToken {
  fontSize: number;
  lineHeight: number;
  fontWeight: '400' | '500' | '600' | '700';
  /** Considerado "texto grande" para WCAG (>=18pt ou >=14pt bold). */
  large: boolean;
  /** Papel de acessibilidade sugerido (títulos usam "header"). */
  header: boolean;
}

export const typography: Record<TextVariant, TypographyToken> = {
  display: { fontSize: 32, lineHeight: 40, fontWeight: '700', large: true, header: true },
  title: { fontSize: 24, lineHeight: 32, fontWeight: '700', large: true, header: true },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: '600', large: true, header: true },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400', large: false, header: false },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600', large: true, header: false },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500', large: false, header: false },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400', large: false, header: false },
};

/** Limite de escala para evitar quebra total de layout; 2.0 cobre os maiores tamanhos de acessibilidade usuais. */
export const MAX_FONT_SCALE = 2;
export const MIN_FONT_SIZE = 12;

/**
 * Escala uma variante pelo fontScale do sistema (Dynamic Type / Tamanho da fonte).
 * Usado para layout manual; o componente Text já deixa o RN aplicar allowFontScaling.
 */
export function scaleTypography(token: TypographyToken, fontScale: number): TypographyToken {
  const s = Math.min(Math.max(fontScale, 1), MAX_FONT_SCALE);
  return { ...token, fontSize: Math.round(token.fontSize * s), lineHeight: Math.round(token.lineHeight * s) };
}
