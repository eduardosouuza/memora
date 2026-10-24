import { useEffect } from 'react';
import { AccessibilityInfo, Modal, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from './Button';
import { Text } from './Text';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  /** Explique o que será perdido e se é irreversível. */
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

/**
 * Diálogo de confirmação destrutiva. "Cancelar" vem primeiro (ordem de foco) e a ação
 * destrutiva usa rótulo explícito (ex.: "Excluir 12 memórias"), nunca só "OK".
 */
export function ConfirmDialog({ visible, title, description, confirmLabel, cancelLabel = 'Cancelar', onConfirm, onCancel, loading }: ConfirmDialogProps) {
  const { colors, spacing, radii, elevation, reduceMotion } = useTheme();
  useEffect(() => {
    if (visible) AccessibilityInfo.announceForAccessibility(`${title}. ${description}`);
  }, [visible, title, description]);
  return (
    <Modal testID="confirm-dialog" transparent visible={visible} animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={onCancel} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'center', padding: spacing.xl, backgroundColor: 'rgba(0,0,0,0.55)' }}>
        <View
          testID="confirm-dialog-panel"
          accessibilityViewIsModal
          style={{ backgroundColor: colors.surfaceElevated, borderRadius: radii.lg, padding: spacing.xl, gap: spacing.md, shadowColor: colors.overlay, ...elevation.high }}
        >
          <Text variant="heading">{title}</Text>
          <Text color="textSecondary">{description}</Text>
          <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
            <Button label={cancelLabel} variant="secondary" onPress={onCancel} disabled={loading} fullWidth />
            <Button label={confirmLabel} variant="destructive" onPress={onConfirm} loading={loading} fullWidth />
          </View>
        </View>
      </View>
    </Modal>
  );
}
