import { useEffect, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from './Button';
import { Text } from './Text';

interface StateAction { label: string; onPress: () => void }

function StateLayout({ title, description, action, children, live }: {
  title: string; description?: string; action?: StateAction; children?: ReactNode; live?: 'polite' | 'assertive';
}) {
  const { spacing } = useTheme();
  return (
    <View
      accessibilityLiveRegion={live}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md }}
    >
      {children}
      <Text variant="heading" style={{ textAlign: 'center' }}>{title}</Text>
      {description ? <Text color="textSecondary" style={{ textAlign: 'center' }}>{description}</Text> : null}
      {action ? <Button label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

export interface EmptyStateProps { title: string; description?: string; action?: StateAction }
export function EmptyState(props: EmptyStateProps) {
  return <StateLayout {...props} />;
}

export interface LoadingStateProps { label?: string }
export function LoadingState({ label = 'Carregando…' }: LoadingStateProps) {
  const { colors, spacing } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md }}
    >
      <ActivityIndicator size="large" color={colors.primary} />
      <Text color="textSecondary">{label}</Text>
    </View>
  );
}

export interface ErrorStateProps { title?: string; description?: string; onRetry?: () => void; retryLabel?: string }
/** Mensagens de erro não devem conter conteúdo pessoal do usuário. */
export function ErrorState({ title = 'Algo deu errado', description, onRetry, retryLabel = 'Tentar novamente' }: ErrorStateProps) {
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(description ? `${title}. ${description}` : title);
  }, [title, description]);
  return <StateLayout title={title} description={description} live="assertive" action={onRetry ? { label: retryLabel, onPress: onRetry } : undefined} />;
}

export interface SuccessStateProps { title: string; description?: string; action?: StateAction }
export function SuccessState(props: SuccessStateProps) {
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(props.title);
  }, [props.title]);
  return <StateLayout {...props} live="polite" />;
}
