import { RecordingPresets, getRecordingPermissionsAsync, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { File } from 'expo-file-system';
import { StatusBar } from 'expo-status-bar';
import { CapturePanel, captureColors } from '../src/capture/CapturePanel';
import { randomUUID } from 'expo-crypto';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Alert, AppState, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { palette } from '@memora/ui/tokens';
import { useExperience } from '../src/experience/state';
import { getSessionUserId, onSessionTokenChange } from '../src/auth/session';
import { useSessionUser } from '../src/auth/provider';
import { CONSENT_POLICY_VERSION, elapsedMs, formatDuration, initialSession, sessionReducer } from '../src/capture/session';
import { isWithinCaptureWindow } from '../src/capture/window';
import { ptBR } from '../src/i18n';
import { persistRecording, uploadQueue } from '../src/upload/native';
import type { ProcessResult, QueueItem } from '../src/upload/queue';

const t = ptBR.capture;
type Perm = 'unknown' | 'granted' | 'denied' | 'blocked';
const KEEP_AWAKE_TAG = 'memora-capture';

export default function CaptureScreen() {
  const colors = { ...palette.dark, background: captureColors.background, surface: captureColors.low, surfaceElevated: captureColors.surface, textPrimary: captureColors.text, textSecondary: captureColors.secondary, primary: captureColors.primary };
  const { captureWindow } = useExperience();
  const user = useSessionUser();
  const captureOwner = useRef<string | null>(null);
  const insets = useSafeAreaInsets();
  const fg = { color: colors.textPrimary };
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const audio = useAudioRecorderState(recorder, 150);
  const [levels, setLevels] = useState<number[]>([]);
  const [markers, setMarkers] = useState<string[]>([]);
  const [s, dispatch] = useReducer(sessionReducer, initialSession);
  const [now, setNow] = useState(Date.now());
  const [perm, setPerm] = useState<Perm>('unknown');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<readonly QueueItem[]>([]);
  const [queueState, setQueueState] = useState<ProcessResult | 'running' | null>(null);
  const stopping = useRef(false);
  const savedRecording = useRef<{ localId: string; fileUri: string } | null>(null);
  const stoppedUri = useRef<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const wasRecording = useRef(false);

  const announce = useCallback((m: string) => {
    setMessage(m);
    AccessibilityInfo.announceForAccessibility(m);
  }, []);

  const kick = useCallback(async () => {
    setQueueState('running');
    setQueueState(await uploadQueue.process().catch(() => 'idle' as const));
  }, []);
  useEffect(() => {
    const unsub = uploadQueue.subscribe(setItems);
    void kick();
    const offTok = onSessionTokenChange(() => void kick());
    return () => { unsub(); offTok(); };
  }, [kick]);
  useEffect(() => {
    const wake = uploadQueue.nextWakeAt();
    if (wake === null || queueState === 'running' || queueState === 'auth_required') return;
    const h = setTimeout(() => void kick(), Math.max(1_000, wake - Date.now()));
    return () => clearTimeout(h);
  }, [items, queueState, kick]);
  useEffect(() => {
    void getRecordingPermissionsAsync().then((p) => setPerm(p.granted ? 'granted' : p.canAskAgain ? 'unknown' : 'blocked'));
  }, []);

  const active = s.phase === 'recording' || s.phase === 'paused';
  usePreventRemove(active || busy || s.phase === 'stopped', () => announce('Finalize a gravação com “Parar e salvar” antes de sair.'));

  useEffect(() => {
    if (audio.isRecording) wasRecording.current = true;
    else if (wasRecording.current && s.phase === 'recording' && !stopping.current) {
      wasRecording.current = false;
      dispatch({ type: 'PAUSE', now: Date.now() });
      announce('A gravação foi interrompida. Confira o áudio e retome quando estiver pronto.');
    }
    if (s.phase !== 'recording') wasRecording.current = false;
  }, [audio.isRecording, s.phase, announce]);

  useEffect(() => {
    if (active && captureOwner.current && captureOwner.current !== user?.uid) dispatch({ type: 'STOP', now: Date.now(), reason: 'interrupted' });
  }, [active, user?.uid]);

  useEffect(() => {
    if (!active || busy) return;
    const h = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (captureWindow.enabled && !isWithinCaptureWindow(new Date(n), captureWindow)) {
        dispatch({ type: 'STOP', now: n, reason: 'window' });
        return;
      }
      dispatch({ type: 'TICK', now: n });
    }, 500);
    return () => clearInterval(h);
  }, [active, busy, captureWindow]);

  useEffect(() => {
    if (!audio.isRecording || audio.metering === undefined) return;
    const amplitude = Math.max(0, Math.min(1, (audio.metering + 60) / 60));
    setLevels((previous) => [...previous.slice(-31), amplitude]);
  }, [audio.metering, audio.durationMillis, audio.isRecording]);

  async function discard() {
    setBusy(true);
    stopping.current = true;
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (uri) { const file = new File(uri); if (file.exists) file.delete(); }
      dispatch({ type: 'RESET' });
      setMarkers([]);
      setLevels([]);
      announce('Grava\u00e7\u00e3o descartada.');
    } catch {
      announce(t.error);
    } finally {
      deactivateKeepAwake(KEEP_AWAKE_TAG);
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      stopping.current = false;
      setBusy(false);
    }
  }

  const finish = useCallback(async () => {
    if (stopping.current) return false;
    stopping.current = true;
    setSaveFailed(false);
    try {
      if (!savedRecording.current) {
        if (!stoppedUri.current) {
          await recorder.stop();
          stoppedUri.current = recorder.uri;
        }
        deactivateKeepAwake(KEEP_AWAKE_TAG);
        const uri = stoppedUri.current;
        if (!uri) throw new Error('no_uri');
        const localId = randomUUID();
        savedRecording.current = { localId, fileUri: persistRecording(uri, localId) };
      }
      const { localId, fileUri } = savedRecording.current;
      if (!captureOwner.current) throw new Error('missing_capture_owner');
      await uploadQueue.enqueue({ localId, fileUri, ownerId: captureOwner.current, mime: 'audio/m4a', durationMs: s.accumulatedMs, consentPolicyVersion: CONSENT_POLICY_VERSION, locale: 'pt-BR' });
      announce(s.stopReason === 'window' ? t.windowClosed : t.saved);
      savedRecording.current = null;
      stoppedUri.current = null;
      void kick();
      return true;
    } catch {
      setSaveFailed(true);
      announce('Não foi possível salvar na fila. Mantenha esta tela aberta e tente salvar novamente.');
      return false;
    } finally {
      stopping.current = false;
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    }
  }, [recorder, s.accumulatedMs, s.stopReason, announce, kick]);

  useEffect(() => {
    if (s.phase === 'stopped' && s.consentAcknowledged && !saveFailed) void finish().then((saved) => { if (saved) dispatch({ type: 'RESET' }); });
  }, [s.phase, s.consentAcknowledged, finish, saveFailed]);

  // A sessão continua com o app minimizado ou a tela bloqueada. O sistema exibe os indicadores nativos.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') void kick();
    });
    return () => sub.remove();
  }, [kick]);

  async function ensurePermission(): Promise<boolean> {
    const p = await requestRecordingPermissionsAsync();
    const next: Perm = p.granted ? 'granted' : p.canAskAgain ? 'denied' : 'blocked';
    setPerm(next);
    return p.granted;
  }

  async function onStart() {
    if (!getSessionUserId()) { router.push('/account'); return; }
    setMessage(null);
    setMarkers([]);
    setLevels([]);
    if (!(await ensurePermission())) return;
    if (captureWindow.enabled && !isWithinCaptureWindow(new Date(), captureWindow)) {
      announce(t.outsideWindow);
      return;
    }
    dispatch({ type: 'REQUEST_START' });
  }

  async function onConsent() {
    const owner = getSessionUserId();
    if (!owner) { dispatch({ type: 'CONSENT_CANCELLED' }); announce('Entre na sua conta antes de gravar.'); return; }
    captureOwner.current = owner;
    setBusy(true);
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, allowsBackgroundRecording: true });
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
    } else if (s.phase === 'paused') {
      setMessage(null);
      recorder.record();
      dispatch({ type: 'RESUME', now: n });
    }
  }

  const elapsed = formatDuration(elapsedMs(s, now));
  const pendingCount = items.length;

  return (
    <CapturePanel
      top={insets.top} bottom={insets.bottom} elapsed={elapsed}
      recording={s.phase === 'recording' && audio.isRecording} paused={s.phase === 'paused' || (s.phase === 'recording' && !audio.isRecording)}
      busy={busy || s.phase === 'stopped'} levels={levels} metering={audio.metering} markers={markers}
      onBack={() => router.canGoBack() ? router.back() : router.replace('/today')}
      onProfile={() => router.push('/settings')}
      onStart={() => void onStart()}
      onStop={() => dispatch({ type: 'STOP', now: Date.now(), reason: 'user' })}
      onPause={onPauseResume}
      onMark={() => { setMarkers((previous) => [...previous, elapsed]); AccessibilityInfo.announceForAccessibility('Ponto marcado nesta sessao.'); }}
      onDiscard={() => Alert.alert('Descartar gravacao?', 'O audio desta sessao sera removido do aparelho.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Descartar', style: 'destructive', onPress: () => void discard() }])}
    >

      <StatusBar style="light" />
      {!user && !active ? <Btn label="Entrar ou criar conta para gravar" onPress={() => router.push('/account')} /> : null}
      {perm === 'denied' ? <Text style={[styles.body, fg]}>{t.permDenied}</Text> : null}
      {perm === 'blocked' ? (
        <>
          <Text style={[styles.body, fg]}>{t.permBlocked}</Text>
          <Btn label={t.openSettings} onPress={() => void Linking.openSettings()} />
        </>
      ) : null}

      <Text style={[styles.small, { color: colors.textSecondary }]}>{t.windowInfo}</Text>
      {message ? <Text accessibilityLiveRegion="polite" style={[styles.body, fg]}>{message}</Text> : null}
      {saveFailed ? <Btn label="Tentar salvar gravação novamente" onPress={() => setSaveFailed(false)} /> : null}

      <Text accessibilityRole="header" style={[styles.h2, fg]}>{ptBR.queue.title}</Text>
      {items.some((item) => !item.ownerId || item.ownerId !== user?.uid) ? <Text style={[styles.small, { color: colors.textSecondary }]}>Há gravações antigas sem conta vinculada ou de outra conta. Elas permanecem no aparelho e não serão enviadas para esta conta.</Text> : null}
      {queueState === 'running' && pendingCount > 0 ? <ActivityIndicator accessibilityLabel={ptBR.queue.sending} /> : null}
      {queueState === 'offline' && pendingCount > 0 ? <Text style={[styles.body, fg]}>{ptBR.queue.offline}</Text> : null}
      {queueState === 'auth_required' ? <Text style={[styles.body, fg]}>{ptBR.queue.authRequired}</Text> : null}
      {pendingCount === 0 ? <Text style={[styles.small, { color: colors.textSecondary }]}>{ptBR.queue.empty}</Text> : null}
      {items.filter((item) => item.ownerId === user?.uid && !!user).map((i) => (
        <View key={i.localId} style={[styles.item, { borderColor: colors.border }]} accessible accessibilityLabel={`${ptBR.queue.item(formatDuration(i.durationMs))}: ${ptBR.queue.step[i.step]}`}>
          <Text style={[styles.body, fg]}>{ptBR.queue.item(formatDuration(i.durationMs))}</Text>
          <Text style={[styles.small, { color: colors.textSecondary }]}>{ptBR.queue.step[i.step]}</Text>
          {i.lastErrorCode === 'stt_audio_limit_or_format' ? <Text style={[styles.small, { color: colors.textSecondary }]}>O áudio excede 24 MiB ou usa um formato incompatível com a transcrição. O arquivo permanece neste aparelho.</Text> : null}
          {i.step === 'failed' ? <Btn label={ptBR.queue.retryItem} secondary onPress={() => void uploadQueue.retry(i.localId).then(kick)} /> : null}
        </View>
      ))}
      {pendingCount > 0 && queueState !== 'running' ? <Btn label={ptBR.queue.retryAll} secondary onPress={() => void kick()} /> : null}

      <Modal visible={s.phase === 'awaiting_consent'} transparent animationType="fade" onRequestClose={() => dispatch({ type: 'CONSENT_CANCELLED' })}>
        <View style={styles.backdrop}>
          <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.surfaceElevated }]}>
            <Text accessibilityRole="header" style={[styles.h2, fg]}>{t.consentTitle}</Text>
            <Text style={[styles.body, fg]}>{t.consentBody}</Text>
            <Btn label={t.consentConfirm} onPress={() => void onConsent()} disabled={busy} />
            <Btn label={t.consentCancel} secondary onPress={() => dispatch({ type: 'CONSENT_CANCELLED' })} disabled={busy} />
          </View>
        </View>
      </Modal>
    </CapturePanel>
  );
}

function Btn(p: { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean; danger?: boolean }) {
  const colors = palette.dark;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!p.disabled }}
      disabled={p.disabled}
      onPress={p.onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: p.disabled ? colors.disabledBackground : p.danger ? (pressed ? colors.dangerPressed : colors.danger) : p.secondary ? colors.surface : pressed ? colors.primaryPressed : colors.primary, borderColor: p.secondary ? colors.borderStrong : 'transparent', borderWidth: 1 }]}
    >
      <Text style={[styles.buttonText, { color: p.disabled ? colors.disabledText : p.secondary ? colors.primary : p.danger ? colors.textOnDanger : colors.textOnPrimary }]}>{p.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 17 },
  small: { fontSize: 14, lineHeight: 22 },
  h2: { fontSize: 22, fontWeight: '700', marginTop: 8 },
  item: { paddingVertical: 8, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#888' },
  button: { minHeight: 54, flexGrow: 1, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '600', textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  sheet: { width: '100%', maxWidth: 520, alignSelf: 'center', borderRadius: 28, padding: 28, gap: 20 },
});

