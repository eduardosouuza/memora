import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Pressable, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export type ToastTone = 'success' | 'info' | 'danger';

export interface ToastProps {
  visible: boolean;
  message: string;
  tone?: ToastTone;
  onDismiss: () => void;
  /** Ação opcional (ex.: "Desfazer"). Com ação, o toast não some sozinho para dar tempo ao leitor de tela. */
  action?: { label: string; onPress: () => void };
  durationMs?: number;
}

export function Toast({ visible, message, tone = 'success', onDismiss, action, durationMs }: ToastProps) {
  const { colors, spacing, radii, elevation, touchTarget, motion, duration } = useTheme();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    AccessibilityInfo.announceForAccessibility(message);
    const ms = duration('fast');
    if (ms === 0) opacity.setValue(1);
    else Animated.timing(opacity, { toValue: 1, duration: ms, useNativeDriver: true }).start();
    if (action) return;
    const t = setTimeout(onDismiss, durationMs ?? motion.toastDuration);
    return () => clearTimeout(t);
  }, [visible, message, action, durationMs, onDismiss, opacity, duration, motion.toastDuration]);

  if (!visible) return null;
  const accent = { success: colors.success, info: colors.info, danger: colors.danger }[tone];
  return (
    <Animated.View
      style={{
        opacity, position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: spacing.xl,
        backgroundColor: colors.surfaceElevated, borderRadius: radii.md, borderLeftWidth: 4, borderLeftColor: accent,
        borderWidth: 1, borderColor: colors.border, padding: spacing.md, shadowColor: '#000', ...elevation.medium,
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
      }}
    >
      <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" accessibilityLabel={message} style={{ flex: 1 }}><Text>{message}</Text></View>
      {action ? (
        <Pressable accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress}
          style={{ minHeight: touchTarget.min, minWidth: touchTarget.min, justifyContent: 'center', paddingHorizontal: spacing.sm }}>
          <Text variant="bodyStrong" color="primary">{action.label}</Text>
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" accessibilityLabel="Fechar aviso" onPress={onDismiss}
        style={{ minHeight: touchTarget.min, minWidth: touchTarget.min, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="bodyStrong" color="textSecondary">✕</Text>
      </Pressable>
    </Animated.View>
  );
}
