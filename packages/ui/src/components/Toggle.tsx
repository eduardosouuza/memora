import { Pressable, Switch, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface ToggleProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

/** Linha inteira é o alvo de toque (role switch), não só o Switch nativo. */
export function Toggle({ label, description, value, onValueChange, disabled }: ToggleProps) {
  const { colors, spacing, touchTarget } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={{ minHeight: touchTarget.comfortable, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm }}
    >
      <View style={{ flex: 1 }}>
        <Text color={disabled ? 'disabledText' : 'textPrimary'}>{label}</Text>
        {description ? <Text variant="caption" color="textSecondary">{description}</Text> : null}
      </View>
      <Switch
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.borderStrong, true: colors.primary }}
        ios_backgroundColor={colors.borderStrong}
      />
    </Pressable>
  );
}
