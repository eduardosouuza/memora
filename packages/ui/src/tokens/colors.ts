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

export const palette = {
  light: {
    background: '#FFFFFF',
    surface: '#F6F7F9',
    surfaceElevated: '#FFFFFF',
    textPrimary: '#14171F',
    textSecondary: '#4A5160',
    textOnPrimary: '#FFFFFF',
    textOnDanger: '#FFFFFF',
    primary: '#3A4FD6',
    primaryPressed: '#2C3DB0',
    danger: '#B3261E',
    dangerPressed: '#8C1D17',
    success: '#1B7A3D',
    warning: '#8A5A00',
    info: '#2A5DB0',
    border: '#D5D9E0',
    borderStrong: '#767C89',
    focus: '#3A4FD6',
    disabledBackground: '#E4E6EA',
    disabledText: '#555C6A',
    overlay: '#000000',
    offlineBackground: '#2B2F38',
    offlineText: '#FFFFFF',
    recording: '#C62828',
    textOnRecording: '#FFFFFF',
  },
  dark: {
    background: '#0F1115',
    surface: '#181B21',
    surfaceElevated: '#22262E',
    textPrimary: '#F2F4F7',
    textSecondary: '#B4BAC5',
    textOnPrimary: '#0F1115',
    textOnDanger: '#0F1115',
    primary: '#9AA8FF',
    primaryPressed: '#B6C0FF',
    danger: '#FF8A80',
    dangerPressed: '#FFABA4',
    success: '#6FD08F',
    warning: '#F2C14E',
    info: '#8DB4F5',
    border: '#343943',
    borderStrong: '#8B919D',
    focus: '#9AA8FF',
    disabledBackground: '#2A2E36',
    disabledText: '#9097A3',
    overlay: '#000000',
    offlineBackground: '#E4E6EA',
    offlineText: '#14171F',
    recording: '#FF8A80',
    textOnRecording: '#0F1115',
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
