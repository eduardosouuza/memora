import type { ReactNode } from 'react';
import { ScrollView, View, type ViewProps } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface ScreenProps extends ViewProps {
  children: ReactNode;
  scroll?: boolean;
  /** Banner exibido no topo (ex.: OfflineBanner). */
  banner?: ReactNode;
}

/**
 * Contêiner raiz de tela. Safe area fica a cargo do app (react-native-safe-area-context)
 * para não acoplar o pacote a uma dependência nativa.
 */
export function Screen({ children, scroll = true, banner, style, ...rest }: ScreenProps) {
  const { colors, spacing } = useTheme();
  const content = { padding: spacing.lg, gap: spacing.lg, flexGrow: 1 };
  return (
    <View style={[{ flex: 1, backgroundColor: colors.background }, style]} {...rest}>
      {banner}
      {scroll ? (
        <ScrollView contentContainerStyle={content} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      ) : (
        <View style={[content, { flex: 1 }]}>{children}</View>
      )}
    </View>
  );
}
