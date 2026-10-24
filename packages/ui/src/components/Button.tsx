import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  accessibilityHint?: string;
  fullWidth?: boolean;
}

export function Button({ label, variant = 'primary', loading = false, disabled, fullWidth, accessibilityLabel, ...rest }: ButtonProps) {
  const { colors, radii, spacing, touchTarget } = useTheme();
  const isDisabled = !!disabled || loading;
  const bg = { primary: colors.primary, destructive: colors.danger, secondary: 'transparent', ghost: 'transparent' }[variant];
  const pressedBg = { primary: colors.primaryPressed, destructive: colors.dangerPressed, secondary: colors.surface, ghost: colors.surface }[variant];
  const fg = variant === 'primary' ? 'textOnPrimary' : variant === 'destructive' ? 'textOnDanger' : 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      hitSlop={4}
      style={({ pressed }) => ({
        minHeight: touchTarget.comfortable,
        minWidth: touchTarget.min,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderRadius: radii.md,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: fullWidth ? 'stretch' : 'auto',
        backgroundColor: isDisabled ? colors.disabledBackground : pressed ? pressedBg : bg,
        borderWidth: variant === 'secondary' ? 1 : 0,
        borderColor: colors.borderStrong,
      })}
      {...rest}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        {loading ? <ActivityIndicator color={colors[isDisabled ? 'disabledText' : fg]} /> : null}
        <Text variant="bodyStrong" color={isDisabled ? 'disabledText' : fg}>{label}</Text>
      </View>
    </Pressable>
  );
}
