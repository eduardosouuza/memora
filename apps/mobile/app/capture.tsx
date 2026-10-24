import { RecordingPresets, getRecordingPermissionsAsync, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { randomUUID } from 'expo-crypto';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Stack } from 'expo-router';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, AppState, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { onSessionTokenChange } from '../src/auth/session';
import { CONSENT_POLICY_VERSION, elapsedMs, formatDuration, initialSession, remainingMs, sessionReducer, shouldWarnLimit } from '../src/capture/session';
import { ptBR } from '../src/i18n';
import { persistRecording, uploadQueue } from '../src/upload/native';
import type { ProcessResult, QueueItem } from '../src/upload/queue';

const t = ptBR.capture;
type Perm = 'unknown' | 'granted' | 'denied' | 'blocked';
const KEEP_AWAKE_TAG = 'memora-capture';

export default function CaptureScreen() {
  const dark = useColorScheme() === 'dark';
  const fg = { color: dark ? '#fff' : '#111' };
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [s, dispatch] = useReducer(sessionReducer, initialSession);
  const [now, setNow] = useState(Date.now());
  const [perm, setPerm] = useState<Perm>('unknown');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<readonly QueueItem[]>([]);
  const [queueState, setQueueState] = useState<ProcessResult | 'running' | null>(null);
  const stopping = useRef(false);

  const announce = useCallback((m: string) => {
    setMessage(m);
    AccessibilityInfo.announceForAccessibility(m);
  }, []);

  // Fila: carregar, assinar, processar ao abrir, ao voltar ao app, ao mudar token e no próximo backoff.
  const kick = useCallback(async () => {
    setQueueState('running');
    setQueueState(await uploadQueue.process().catch(() => 'idle' as const));
  }, []);
  useEffect(() => {
    const unsub = uploadQueue.subscribe(setItems);
    void kick();
    const offTok = onSessionTokenChange(() => void kick());
    return () => {
      unsub();
      offTok();
    };
  }, [kick]);
  useEffect(() => {
    const wake = uploadQueue.nextWakeAt();
    if (wake === null || queueState === 'running') return;
    const h = setTimeout(() => void kick(), Math.max(1_000, wake - Date.now()));
    return () => clearTimeout(h);
  }, [items, queueState, kick]);

  useEffect(() => {
    void getRecordingPermissionsAsync().then((p) => setPerm(p.granted ? 'granted' : p.canAskAgain ? 'unknown' : 'blocked'));
  }, []);

  const active = s.phase === 'recording' || s.phase === 'paused';

  // Timer de UI + verificação do limite de 60 min.
  useEffect(() => {
    if (!active) return;
    const h = setInterval(() => {
      const n = Date.now();
      setNow(n);
      dispatch({ type: 'TICK', now: n });
    }, 500);
    return () => clearInterval(h);
  }, [active]);

  const finish = useCallback(async () => {
    if (stopping.current) return;
    stopping.current = true;
    try {
      await recorder.stop();
      deactivateKeepAwake(KEEP_AWAKE_TAG);
      const uri = recorder.uri;
      if (!uri) throw new Error('no_uri');
      const localId = randomUUID();
      const fileUri = persistRecording(uri, localId);
      await uploadQueue.enqueue({ localId, fileUri, mime: 'audio/m4a', durationMs: s.accumulatedMs, consentPolicyVersion: CONSENT_POLICY_VERSION, locale: 'pt-BR' });
      announce(s.stopReason === 'limit' ? t.limitReached : t.saved);
      void kick();
    } catch {
      announce(t.error);
    } finally {
      stopping.current = false;
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    }
  }, [recorder, s.accumulatedMs, s.stopReason, announce, kick]);

  // Quando a máquina de estados entra em `stopped` (usuário ou limite), finaliza o arquivo.
  useEffect(() => {
    if (s.phase === 'stopped' && s.consentAcknowledged) void finish().then(() => dispatch({ type: 'RESET' }));
  }, [s.phase, s.consentAcknowledged, finish]);

  // Sem gravação em segundo plano: ao sair do app, pausa e avisa.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active' && s.phase === 'recording') {
        recorder.pause();
        dispatch({ type: 'PAUSE', now: Date.now() });
        setMessage(t.interrupted);
      }
      if (st === 'active') void kick();
    });
    return () => sub.remove();
  }, [s.phase, recorder, kick]);

  async function ensurePermission(): Promise<boolean> {
    const p = await requestRecordingPermissionsAsync();
    const next: Perm = p.granted ? 'granted' : p.canAskAgain ? 'denied' : 'blocked';
    setPerm(next);
    return p.granted;
  }

  async function onStart() {
    setMessage(null);
    if (!(await ensurePermission())) return;
    dispatch({ type: 'REQUEST_START' });
  }

  async function onConsent() {
    setBusy(true);
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, allowsBackgroundRecording: false });
      await recorder.prepareToRecordAsync();
      recorder.record();
      await activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => undefined);
      dispatch({ type: 'CONSENT_CONFIRMED', now: Date.now() });
      AccessibilityInfo.announceForAccessibility(t.recording);
    } catch {
      dispatch({ type: 'CONSENT_CANCELLED' });
      announce(t.error);
    } finally {
      setBusy(false);
    }
  }

  function onPauseResume() {
    const n = Date.now();
    if (s.phase === 'recording') {
      recorder.pause();
      dispatch({ type: 'PAUSE', now: n });
    } else if (s.phase === 'paused' && remainingMs(s, n) > 0) {
      setMessage(null);
      recorder.record();
      dispatch({ type: 'RESUME', now: n });
    }
  }

  const elapsed = formatDuration(elapsedMs(s, now));
  const pendingCount = items.length;

  return (
    <ScrollView contentContainerStyle={[styles.root, { backgroundColor: dark ? '#111' : '#fff' }]}>
      <Stack.Screen options={{ title: t.title }} />

      {active ? (
        <View
          accessible
          accessibilityRole="timer"
          accessibilityLiveRegion="polite"
          accessibilityLabel={`${s.phase === 'recording' ? t.recording : t.paused}. ${t.elapsedA11y(elapsed)}`}
          style={[styles.indicator, s.phase === 'recording' ? styles.indicatorRec : styles.indicatorPaused]}
        >
          <View style={[styles.dot, { opacity: s.phase === 'recording' ? 1 : 0.4 }]} />
          <Text style={styles.indicatorText}>{s.phase === 'recording' ? t.recording : t.paused}</Text>
          <Text style={styles.timer}>{elapsed}</Text>
        </View>
      ) : null}

      {active && shouldWarnLimit(s, now) ? (
        <Text accessibilityLiveRegion="assertive" style={[styles.warn]}>{t.limitWarning(formatDuration(remainingMs(s, now)))}</Text>
      ) : null}

      {perm === 'denied' ? <Text style={[styles.body, fg]}>{t.permDenied}</Text> : null}
      {perm === 'blocked' ? (
        <>
          <Text style={[styles.body, fg]}>{t.permBlocked}</Text>
          <Btn label={t.openSettings} onPress={() => void Linking.openSettings()} />
        </>
      ) : null}

      {!active ? (
        perm !== 'blocked' ? <Btn label={perm === 'denied' ? t.permAsk : t.start} onPress={() => void onStart()} disabled={busy} /> : null
      ) : (
        <View style={styles.row}>
          <Btn label={s.phase === 'recording' ? t.pause : t.resume} onPress={onPauseResume} secondary disabled={s.phase === 'paused' && remainingMs(s, now) <= 0} />
          <Btn label={t.stop} onPress={() => dispatch({ type: 'STOP', now: Date.now(), reason: 'user' })} danger />
        </View>
      )}
      <Text style={[styles.small, fg]}>{t.limitInfo}</Text>
      {message ? <Text accessibilityLiveRegion="polite" style={[styles.body, fg]}>{message}</Text> : null}

      <Text accessibilityRole="header" style={[styles.h2, fg]}>{ptBR.queue.title}</Text>
      {queueState === 'running' && pendingCount > 0 ? <ActivityIndicator accessibilityLabel={ptBR.queue.sending} /> : null}
      {queueState === 'offline' && pendingCount > 0 ? <Text style={[styles.body, fg]}>{ptBR.queue.offline}</Text> : null}
      {queueState === 'auth_required' ? <Text style={[styles.body, fg]}>{ptBR.queue.authRequired}</Text> : null}
      {pendingCount === 0 ? <Text style={[styles.small, fg]}>{ptBR.queue.empty}</Text> : null}
      {items.map((i) => (
        <View key={i.localId} style={styles.item} accessible accessibilityLabel={`${ptBR.queue.item(formatDuration(i.durationMs))}: ${ptBR.queue.step[i.step]}`}>
          <Text style={[styles.body, fg]}>{ptBR.queue.item(formatDuration(i.durationMs))}</Text>
          <Text style={[styles.small, fg]}>{ptBR.queue.step[i.step]}</Text>
          {i.step === 'failed' ? <Btn label={ptBR.queue.retryItem} secondary onPress={() => void uploadQueue.retry(i.localId).then(kick)} /> : null}
        </View>
      ))}
      {pendingCount > 0 && queueState !== 'running' ? <Btn label={ptBR.queue.retryAll} secondary onPress={() => void kick()} /> : null}

      <Modal visible={s.phase === 'awaiting_consent'} transparent animationType="fade" onRequestClose={() => dispatch({ type: 'CONSENT_CANCELLED' })}>
        <View style={styles.backdrop}>
          <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: dark ? '#222' : '#fff' }]}>
            <Text accessibilityRole="header" style={[styles.h2, fg]}>{t.consentTitle}</Text>
            <Text style={[styles.body, fg]}>{t.consentBody}</Text>
            <Btn label={t.consentConfirm} onPress={() => void onConsent()} disabled={busy} />
            <Btn label={t.consentCancel} secondary onPress={() => dispatch({ type: 'CONSENT_CANCELLED' })} disabled={busy} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function Btn(p: { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean; danger?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!p.disabled }}
      disabled={p.disabled}
      onPress={p.onPress}
      style={[styles.button, p.secondary && styles.buttonSecondary, p.danger && styles.buttonDanger, p.disabled && { opacity: 0.5 }]}
    >
      <Text style={[styles.buttonText, p.secondary && { color: '#3b5bdb' }]}>{p.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, padding: 24, gap: 16 },
  indicator: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 12 },
  indicatorRec: { backgroundColor: '#c92a2a' },
  indicatorPaused: { backgroundColor: '#5c5f66' },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#fff' },
  indicatorText: { color: '#fff', fontSize: 18, fontWeight: '700', flex: 1 },
  timer: { color: '#fff', fontSize: 22, fontVariant: ['tabular-nums'], fontWeight: '700' },
  warn: { fontSize: 16, color: '#e67700', fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12 },
  body: { fontSize: 17 },
  small: { fontSize: 14, opacity: 0.75 },
  h2: { fontSize: 22, fontWeight: '700', marginTop: 8 },
  item: { paddingVertical: 8, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#888' },
  button: { flexGrow: 1, minHeight: 48, paddingHorizontal: 16, borderRadius: 8, backgroundColor: '#3b5bdb', alignItems: 'center', justifyContent: 'center' },
  buttonSecondary: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#3b5bdb' },
  buttonDanger: { backgroundColor: '#c92a2a' },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '600', textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  sheet: { borderRadius: 12, padding: 20, gap: 16 },
});
