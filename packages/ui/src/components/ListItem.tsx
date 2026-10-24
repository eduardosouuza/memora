import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface ListItemProps {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  accessibilityHint?: string;
  disabled?: boolean;
}

export function ListItem({ title, subtitle, leading, trailing, onPress, accessibilityHint, disabled }: ListItemProps) {
  const { colors, spacing, touchTarget } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 }}>
      {leading}
      <View style={{ flex: 1 }}>
        <Text variant="body" color={disabled ? 'disabledText' : 'textPrimary'}>{title}</Text>
        {subtitle ? <Text variant="caption" color="textSecondary">{subtitle}</Text> : null}
      </View>
      {trailing}
    </View>
  );
  const style = { minHeight: touchTarget.comfortable, paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, justifyContent: 'center' as const };
  if (!onPress) {
    return <View accessible accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title} style={style}>{body}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [style, { backgroundColor: pressed ? colors.surface : 'transparent' }]}
    >
      {body}
    </Pressable>
  );
}
