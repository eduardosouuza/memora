import { palette } from '@memora/ui/tokens';
import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import { useAppearancePreference } from './experience/state';

/** Shared pure tokens; components use the app's own React runtime. */
export function useAppColors() {
  const preference = useAppearancePreference();
  const system = useColorScheme();
  return palette[(preference === 'system' ? system : preference) === 'dark' ? 'dark' : 'light'];
}

export function MemoryMark({ large = false }: { large?: boolean }) {
  const colors = useAppColors();
  const size = large ? 96 : 32;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {[-35, 35].map((rotation) => (
        <View key={rotation} style={{ position: 'absolute', width: size * 0.53, height: size * 0.9, borderWidth: large ? 2 : 1.7, borderColor: colors.primary, borderRadius: size, transform: [{ rotate: `${rotation}deg` }] }} />
      ))}
    </View>
  );
}

export function Brand() {
  const colors = useAppColors();
  return <View style={design.row}><MemoryMark /><Text style={[design.wordmark, { color: colors.textPrimary }]}>memora</Text></View>;
}

export const design = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wordmark: { fontSize: 27, fontWeight: '600', letterSpacing: -1.3 },
  eyebrow: { fontSize: 12, lineHeight: 18, fontWeight: '600', letterSpacing: 2 },
  title: { fontSize: 40, lineHeight: 48, fontWeight: '500', letterSpacing: -1.7 },
  body: { fontSize: 16, lineHeight: 26 },
  caption: { fontSize: 13, lineHeight: 21 },
});
