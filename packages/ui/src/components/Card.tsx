import type { ReactNode } from 'react';
import { Pressable, View, type ViewProps } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface CardProps extends ViewProps {
  children: ReactNode;
  /** Se definido, o card inteiro vira um botão; exige accessibilityLabel. */
  onPress?: () => void;
  accessibilityLabel?: string;
}

export function Card({ children, onPress, accessibilityLabel, style, ...rest }: CardProps) {
  const { colors, radii, spacing, elevation, touchTarget } = useTheme();
  const base = {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    ...elevation.low,
  };
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [base, { minHeight: touchTarget.min, opacity: pressed ? 0.85 : 1 }, style]}
        {...rest}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[base, style]} {...rest}>{children}</View>;
}
