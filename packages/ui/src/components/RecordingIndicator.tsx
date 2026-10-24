import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { formatElapsed } from '../utils/time';

export type RecordingStatus = 'recording' | 'paused';

export interface RecordingIndicatorProps {
  /**
   * Estado REAL do gravador, vindo do módulo de captura do app. Não renderize este
   * componente se não houver gravação efetivamente ativa ou pausada (MEMORA_PROJECT §15).
   */
  status: RecordingStatus;
  /** Tempo decorrido em ms, medido pelo gravador. */
  elapsedMs: number;
}

/** Indicador persistente: cor + ponto + texto (nunca só cor nem só som). */
export function RecordingIndicator({ status, elapsedMs }: RecordingIndicatorProps) {
  const { colors, spacing, radii, touchTarget } = useTheme();
  const recording = status === 'recording';
  const label = recording ? 'Gravando' : 'Gravação pausada';
  const time = formatElapsed(elapsedMs);
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${label}, ${time}`}
      accessibilityLiveRegion="polite"
      style={{
        minHeight: touchTarget.min, flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
        paddingHorizontal: spacing.lg, borderRadius: radii.pill,
        backgroundColor: recording ? colors.recording : colors.surface,
        borderWidth: recording ? 0 : 2, borderColor: colors.recording, alignSelf: 'flex-start',
      }}
    >
      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: recording ? colors.textOnRecording : colors.recording }} />
      <Text variant="bodyStrong" color={recording ? 'textOnRecording' : 'textPrimary'}>{`${label} · ${time}`}</Text>
    </View>
  );
}
