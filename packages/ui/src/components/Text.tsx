import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { MAX_FONT_SCALE, type TextVariant, type ColorTokens } from '../tokens';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: keyof ColorTokens;
}

/** Texto com Dynamic Type: allowFontScaling sempre ativo, com teto MAX_FONT_SCALE. */
export function Text({ variant = 'body', color = 'textPrimary', style, ...rest }: TextProps) {
  const { typography, colors } = useTheme();
  const t = typography[variant];
  return (
    <RNText
      allowFontScaling
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      accessibilityRole={t.header ? 'header' : undefined}
      style={[{ fontSize: t.fontSize, lineHeight: t.lineHeight, fontWeight: t.fontWeight, color: colors[color] }, style]}
      {...rest}
    />
  );
}
