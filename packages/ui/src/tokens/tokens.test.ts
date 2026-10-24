import { describe, expect, it } from 'vitest';
import {
  WCAG_AA, contrastPairs, contrastRatio, palette, relativeLuminance,
  scaleTypography, typography, MAX_FONT_SCALE, MIN_FONT_SIZE, resolveDuration, touchTarget, spacing,
} from './index';

describe('contraste', () => {
  it('calcula razões conhecidas', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1);
    expect(() => contrastRatio('red', '#FFFFFF')).toThrow();
  });

  for (const scheme of ['light', 'dark'] as const) {
    describe(`tema ${scheme}`, () => {
      for (const { fg, bg, min } of contrastPairs) {
        it(`${fg} sobre ${bg} >= ${WCAG_AA[min]}:1`, () => {
          const ratio = contrastRatio(palette[scheme][fg], palette[scheme][bg]);
          expect(ratio).toBeGreaterThanOrEqual(WCAG_AA[min]);
        });
      }
    });
  }

  it('temas têm as mesmas chaves', () => {
    expect(Object.keys(palette.dark).sort()).toEqual(Object.keys(palette.light).sort());
  });
});

describe('tipografia', () => {
  it('respeita tamanho mínimo e line-height >= 1.2x', () => {
    for (const t of Object.values(typography)) {
      expect(t.fontSize).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
      expect(t.lineHeight / t.fontSize).toBeGreaterThanOrEqual(1.2);
    }
  });
  it('escala com fontScale com teto', () => {
    expect(scaleTypography(typography.body, 1.5).fontSize).toBe(24);
    expect(scaleTypography(typography.body, 5).fontSize).toBe(16 * MAX_FONT_SCALE);
    expect(scaleTypography(typography.body, 0.8).fontSize).toBe(16);
  });
});

describe('layout e motion', () => {
  it('alvo de toque >= 44', () => expect(touchTarget.min).toBeGreaterThanOrEqual(44));
  it('espaçamento em grade de 2/4', () => {
    for (const v of Object.values(spacing)) expect(v % 2).toBe(0);
  });
  it('reduce motion zera durações', () => {
    expect(resolveDuration('normal', true)).toBe(0);
    expect(resolveDuration('normal', false)).toBe(250);
  });
});
