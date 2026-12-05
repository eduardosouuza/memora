export type ColorScheme = 'light' | 'dark';

export interface ColorTokens {
  background: string;
  surface: string;
  surfaceElevated: string;
  textPrimary: string;
  textSecondary: string;
  textOnPrimary: string;
  textOnDanger: string;
  primary: string;
  primaryPressed: string;
  danger: string;
  dangerPressed: string;
  success: string;
  warning: string;
  info: string;
  border: string;
  /** Borda de controles (campos, toggle desligado): exige 3:1 contra a superfície. */
  borderStrong: string;
  focus: string;
  disabledBackground: string;
  disabledText: string;
  overlay: string;
  offlineBackground: string;
  offlineText: string;
  /** Indicador de gravação ativa (vermelho), sempre acompanhado de texto/ícone. */
  recording: string;
  textOnRecording: string;
}

// Paleta Obsidian Intelligence do projeto Memora no Stitch; claro adaptado localmente.
export const palette = {
  light: {
    background: '#FFFFFF',
    surface: '#F2F2F2',
    surfaceElevated: '#FFFFFF',
    textPrimary: '#090909',
    textSecondary: '#636363',
    textOnPrimary: '#FFFFFF',
    textOnDanger: '#FFFFFF',
    primary: '#090909',
    primaryPressed: '#303030',
    danger: '#B3261E',
    dangerPressed: '#8C1D17',
    success: '#1B7A3D',
    warning: '#8A5A00',
    info: '#525252',
    border: '#DADADA',
    borderStrong: '#767676',
    focus: '#090909',
    disabledBackground: '#E4E4E4',
    disabledText: '#525252',
    overlay: '#000000',
    offlineBackground: '#191919',
    offlineText: '#FFFFFF',
    recording: '#C62828',
    textOnRecording: '#FFFFFF',
  },
  dark: {
    background: '#090909',
    surface: '#191919',
    surfaceElevated: '#222222',
    textPrimary: '#FFFFFF',
    textSecondary: '#969696',
    textOnPrimary: '#000000',
    textOnDanger: '#000000',
    primary: '#FFFFFF',
    primaryPressed: '#E2E2E2',
    danger: '#FF6961',
    dangerPressed: '#FFB4AB',
    success: '#30D158',
    warning: '#FFD60A',
    info: '#C4C7C8',
    border: '#303030',
    borderStrong: '#8E9192',
    focus: '#FFFFFF',
    disabledBackground: '#2A2A2A',
    disabledText: '#969696',
    overlay: '#000000',
    offlineBackground: '#E2E2E2',
    offlineText: '#090909',
    recording: '#FF3B30',
    textOnRecording: '#000000',
  },
} as const satisfies Record<ColorScheme, ColorTokens>;

/** Pares texto/fundo que DEVEM passar AA; verificados em colors.test.ts. */
export const contrastPairs: ReadonlyArray<{ fg: keyof ColorTokens; bg: keyof ColorTokens; min: 'normalText' | 'uiComponent' }> = [
  { fg: 'textPrimary', bg: 'background', min: 'normalText' },
  { fg: 'textPrimary', bg: 'surface', min: 'normalText' },
  { fg: 'textPrimary', bg: 'surfaceElevated', min: 'normalText' },
  { fg: 'textSecondary', bg: 'background', min: 'normalText' },
  { fg: 'textSecondary', bg: 'surface', min: 'normalText' },
  { fg: 'textSecondary', bg: 'surfaceElevated', min: 'normalText' },
  { fg: 'textOnPrimary', bg: 'primary', min: 'normalText' },
  { fg: 'textOnPrimary', bg: 'primaryPressed', min: 'normalText' },
  { fg: 'textOnDanger', bg: 'danger', min: 'normalText' },
  { fg: 'textOnDanger', bg: 'dangerPressed', min: 'normalText' },
  { fg: 'primary', bg: 'background', min: 'normalText' },
  { fg: 'primary', bg: 'surface', min: 'normalText' },
  { fg: 'danger', bg: 'background', min: 'normalText' },
  { fg: 'danger', bg: 'surface', min: 'normalText' },
  { fg: 'success', bg: 'background', min: 'normalText' },
  { fg: 'success', bg: 'surface', min: 'normalText' },
  { fg: 'warning', bg: 'background', min: 'normalText' },
  { fg: 'warning', bg: 'surface', min: 'normalText' },
  { fg: 'info', bg: 'background', min: 'normalText' },
  { fg: 'disabledText', bg: 'disabledBackground', min: 'normalText' },
  { fg: 'offlineText', bg: 'offlineBackground', min: 'normalText' },
  { fg: 'textPrimary', bg: 'surfaceElevated', min: 'normalText' },
  { fg: 'borderStrong', bg: 'background', min: 'uiComponent' },
  { fg: 'borderStrong', bg: 'surface', min: 'uiComponent' },
  { fg: 'focus', bg: 'background', min: 'uiComponent' },
  { fg: 'primary', bg: 'surfaceElevated', min: 'uiComponent' },
  { fg: 'textOnRecording', bg: 'recording', min: 'normalText' },
  { fg: 'recording', bg: 'background', min: 'uiComponent' },
  { fg: 'recording', bg: 'surface', min: 'uiComponent' },
];
