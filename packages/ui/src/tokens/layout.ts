export const spacing = { none: 0, xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export type SpacingToken = keyof typeof spacing;

export const radii = { none: 0, sm: 6, md: 10, lg: 16, xl: 24, pill: 999 } as const;

/** Alvo mínimo de toque: 44pt (Apple HIG); Android recomenda 48dp, usado como padrão confortável. */
export const touchTarget = { min: 44, comfortable: 48 } as const;

export interface ElevationToken {
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffset: { width: number; height: number };
  elevation: number;
}

export const elevation: Record<'none' | 'low' | 'medium' | 'high', ElevationToken> = {
  none: { shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width: 0, height: 0 }, elevation: 0 },
  low: { shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  medium: { shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  high: { shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
};
