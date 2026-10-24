import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { Link } from 'expo-router';
import { fetchHealth, type HealthState } from '../src/api';
import { ptBR } from '../src/i18n';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export default function Home() {
  const dark = useColorScheme() === 'dark';
  const [state, setState] = useState<HealthState | 'loading'>('loading');
  const load = useCallback(() => {
    setState('loading');
    void fetchHealth(API_URL).then(setState);
  }, []);
  useEffect(load, [load]);

  const fg = { color: dark ? '#fff' : '#111' };
  const label =
    state === 'loading' ? ptBR.loading : state.kind === 'ok' ? ptBR.ok : state.kind === 'degraded' ? ptBR.degraded : ptBR.offline;

  return (
    <View style={[styles.root, { backgroundColor: dark ? '#111' : '#fff' }]}>
      <Text accessibilityRole="header" style={[styles.title, fg]}>{ptBR.appName}</Text>
      <Text style={[styles.body, fg]}>{ptBR.slogan}</Text>
      <View accessibilityLiveRegion="polite" style={styles.status}>
        <Text style={[styles.body, fg]}>{ptBR.apiStatus}: </Text>
        {state === 'loading' ? <ActivityIndicator accessibilityLabel={ptBR.loading} /> : <Text style={[styles.body, fg]}>{label}</Text>}
      </View>
      {state !== 'loading' && state.kind !== 'ok' ? (
        <Pressable accessibilityRole="button" onPress={load} style={styles.button}>
          <Text style={styles.buttonText}>{ptBR.retry}</Text>
        </Pressable>
      ) : null}
      <Link href="/capture" asChild>
        <Pressable accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonText}>{ptBR.openCapture}</Text>
        </Pressable>
      </Link>
      <Text style={[styles.notice, fg]}>{ptBR.notice}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 24, gap: 16, justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: '700' },
  body: { fontSize: 17 },
  status: { flexDirection: 'row', alignItems: 'center' },
  button: { minHeight: 48, borderRadius: 8, backgroundColor: '#3b5bdb', alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  notice: { fontSize: 14, opacity: 0.7 },
});
