import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface OfflineBannerProps {
  /** Estado de conectividade vem do app (ex.: @react-native-community/netinfo); o pacote não detecta rede. */
  visible: boolean;
  message?: string;
}

export function OfflineBanner({ visible, message = 'Você está offline. As alterações serão sincronizadas quando a conexão voltar.' }: OfflineBannerProps) {
  const { colors, spacing, touchTarget } = useTheme();
  if (!visible) return null;
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      accessibilityLabel={message}
      style={{ minHeight: touchTarget.min, justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, backgroundColor: colors.offlineBackground }}
    >
      <Text variant="label" color="offlineText">{message}</Text>
    </View>
  );
}
