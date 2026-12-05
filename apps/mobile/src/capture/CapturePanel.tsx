import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Icon, type IconName } from '../experience/Icon';

// Colors and proportions from Stitch: Gravação Ativa com Consentimento.
export const captureColors = { background: '#131313', low: '#1C1B1B', lowest: '#0E0E0E', surface: '#201F1F', high: '#2A2A2A', primary: '#FFFFFF', text: '#E5E2E1', secondary: '#C4C7C8', muted: '#969696', error: '#FFB4AB' };
type Props = {
  recording: boolean; paused?: boolean; busy?: boolean; web?: boolean; elapsed: string;
  levels?: readonly number[]; metering?: number; markers?: readonly string[]; top: number; bottom: number;
  onBack: () => void; onProfile: () => void; onStart?: () => void; onStop?: () => void;
  onPause?: () => void; onDiscard?: () => void; onMark?: () => void; children?: ReactNode;
};
const c = captureColors;
export function CapturePanel(p: Props) {
  const active = p.recording || p.paused;
  const level = (p.levels ?? []).slice(-18);
  return <View style={[s.screen, { paddingTop: p.top }]}>
    <View style={s.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={p.onBack} style={s.iconButton}><Icon name="back" color={c.text} size={24} /></Pressable>
      <View style={s.mark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Svg width={32} height={32} viewBox="0 0 32 32"><Ellipse cx={16} cy={16} rx={8} ry={14} rotation={-35} origin="16,16" stroke={c.primary} strokeWidth={1.7} fill="none" /><Ellipse cx={16} cy={16} rx={8} ry={14} rotation={35} origin="16,16" stroke={c.primary} strokeWidth={1.7} fill="none" /></Svg></View>
      <Text accessibilityRole="header" style={s.heading}>Gravar</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Abrir ajustes" onPress={p.onProfile} style={s.avatar}><Icon name="person" color="#2F3131" size={21} /></Pressable>
    </View>
    <ScrollView contentContainerStyle={[s.content, { paddingBottom: Math.max(p.bottom, 24) }]}>
      <View style={[s.card, s.shield]}>
        <View style={s.shieldIcon}><Icon name="shield" size={16} color={c.primary} /></View>
        <View style={s.flex}>
          <Text style={[s.overline, { color: c.primary }]}>GRAVAÇÃO PROTEGIDA <Text style={s.muted}> · Controle local</Text></Text>
          <Text style={s.small}>{p.web ? 'Microfone inativo • Prévia web' : active ? `${p.recording ? 'Microfone ativo' : 'Gravação pausada'} • Consentimento confirmado` : 'Microfone inativo • Consentimento antes de gravar'}</Text>
        </View>
        <Icon name="lock" size={18} color={c.muted} />
      </View>
      <View style={s.core}>
        <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}><Svg width="100%" height="100%"><Defs><LinearGradient id="captureGlow" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.high} stopOpacity={0.35} /><Stop offset="0.65" stopColor={c.lowest} stopOpacity={0} /></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#captureGlow)" /></Svg></View>
        <View style={s.liveRow}>
          <View style={[s.dot, { backgroundColor: p.recording ? c.primary : c.muted }]} />
          <Text style={s.live}>{p.recording ? 'AO VIVO' : p.paused ? 'EM PAUSA' : p.busy ? 'SALVANDO' : 'PRONTO PARA GRAVAR'}</Text>
          {active ? <Text style={s.mono}>Áudio M4A</Text> : null}
        </View>
        <Text accessibilityRole="timer" accessibilityLabel={`Tempo de gravação: ${p.elapsed}`} style={s.timer}>{p.elapsed}</Text>
        <View accessible={false} accessibilityElementsHidden style={s.wave}>
          {Array.from({ length: 18 }, (_, i) => <View key={i} style={{ width: 4, borderRadius: 3, height: p.recording ? 4 + Math.max(0, Math.min(1, level[i] ?? 0)) * 76 : 4, backgroundColor: i === 0 || i > 15 ? '#353534' : i % 4 === 0 ? c.secondary : c.primary }} />)}
        </View>
        <View style={s.device}><Icon name="mic" size={14} color={c.secondary} /><Text style={[s.mono, { color: c.secondary, flexShrink: 1, textAlign: 'center' }]}>{p.web ? 'Gravação disponível no aplicativo' : p.recording ? `Microfone do aparelho${p.metering !== undefined && Number.isFinite(p.metering) ? ` (${Math.round(p.metering)} dB)` : ''}` : p.paused ? 'Microfone em pausa' : 'Aguardando captura de áudio'}</Text></View>
      </View>
      <View style={[s.card, { backgroundColor: c.surface }]}>
        <View style={s.sectionRow}><Icon name="wave" size={17} color={c.primary} /><Text style={[s.overline, s.flex]}>TRANSCRIÇÃO EM TEMPO REAL</Text><Text style={s.mono}>Indisponível</Text></View>
        <View style={s.transcript}><Text style={s.body}><Text style={s.muted}>{p.web ? 'Abra o Memora no iPhone ou Android para iniciar uma gravação com consentimento. ' : 'Seu áudio será salvo ao concluir a gravação. '}</Text><Text style={{ color: c.text }}>A transcrição em tempo real ainda não está conectada.</Text></Text></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.markers}>
          <Text style={s.small}>Marcadores:</Text>
          {p.markers?.length ? p.markers.map((m, i) => <View key={i} style={s.chip}><Icon name="bookmark" size={13} color={c.primary} /><Text style={s.mono}>{m} Destaque</Text></View>) : <Text style={[s.mono, s.muted]}>Nenhum nesta sessão</Text>}
        </ScrollView>
        {p.markers?.length ? <Text style={[s.note, { marginTop: 8 }]}>Marcadores temporários: visíveis apenas nesta sessão.</Text> : null}
      </View>
      <View style={[s.card, { gap: 16 }]}>
        <Control label="Marcar Ponto Relevante" icon="bookmark" onPress={p.onMark} disabled={!active || p.busy || p.web} style="marker" />
        <View style={s.controls}>
          <Control label="Descartar" icon="trash" onPress={p.onDiscard} disabled={!active || p.busy || p.web} style="side" danger />
          <Control label={p.busy ? 'Salvando…' : active ? 'Concluir Gravação' : 'Iniciar Gravação'} icon={active ? 'stop' : 'mic'} onPress={active ? p.onStop : p.onStart} disabled={p.busy || p.web} style="primary" />
          <Control label={p.paused ? 'Retomar' : 'Pausar'} icon={p.paused ? 'play' : 'pause'} onPress={p.onPause} disabled={!active || p.busy || p.web} style="side" />
        </View>
      </View>
      <View style={s.notice}><Icon name="shield" size={17} color={c.muted} /><Text style={[s.note, s.flex]}>Você controla quando gravar. Ao concluir, o áudio fica na fila local para envio à sua conta quando houver conexão e login.</Text></View>
      {p.children}
    </ScrollView>
  </View>;
}
function Control(p: { label: string; icon: IconName; onPress?: () => void; disabled?: boolean; danger?: boolean; style: 'primary' | 'side' | 'marker' }) {
  const color = p.style === 'primary' ? '#2F3131' : p.danger ? c.error : c.text;
  return <Pressable accessibilityRole="button" accessibilityLabel={p.label} accessibilityState={{ disabled: !!p.disabled }} disabled={p.disabled} onPress={p.onPress} style={({ pressed }) => [s.control, p.style === 'primary' ? s.primary : p.style === 'side' ? s.side : s.markerButton, { opacity: p.disabled ? 0.42 : pressed ? 0.75 : 1 }]}>
    {p.icon === 'stop' ? <View style={{ width: 16, height: 16, borderRadius: 2, backgroundColor: color }} /> : <Icon name={p.icon} color={color} size={p.style === 'primary' ? 18 : 20} />}
    <Text style={{ color, fontSize: p.style === 'side' ? 11 : 13, fontWeight: p.style === 'primary' ? '600' : '500', textAlign: 'center', flexShrink: 1 }}>{p.label}</Text>
  </Pressable>;
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  header: { width: '100%', maxWidth: 520, alignSelf: 'center', minHeight: 64, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 32, alignItems: 'center' },
  heading: { color: c.primary, fontSize: 18, fontWeight: '600', letterSpacing: -0.4, flex: 1 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 8, gap: 16 },
  card: { padding: 16, borderRadius: 12, backgroundColor: c.low },
  shield: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  shieldIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.high, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 }, muted: { color: c.muted },
  overline: { fontSize: 11, lineHeight: 16, letterSpacing: 0.6, fontWeight: '500', color: c.secondary },
  small: { fontSize: 12, lineHeight: 17, color: c.secondary },
  core: { padding: 24, borderRadius: 12, backgroundColor: c.lowest, alignItems: 'center', justifyContent: 'center', minHeight: 236, overflow: 'hidden' },
  liveRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  live: { color: c.secondary, fontSize: 11, letterSpacing: 1.4 },
  mono: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 12, lineHeight: 16, color: c.muted },
  timer: { color: c.primary, fontSize: 30, lineHeight: 36, fontWeight: '600', letterSpacing: -0.75, fontVariant: ['tabular-nums'], marginVertical: 4 },
  wave: { width: '100%', height: 96, flexDirection: 'row', gap: 4, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  device: { flexDirection: 'row', gap: 6, alignItems: 'center', borderRadius: 30, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: c.surface, marginTop: 4 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, flexWrap: 'wrap' },
  transcript: { borderRadius: 8, backgroundColor: c.low, padding: 8, minHeight: 128, justifyContent: 'center' },
  body: { color: c.secondary, fontSize: 14, lineHeight: 23 },
  markers: { alignItems: 'center', gap: 6, paddingTop: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 30, backgroundColor: c.high },
  controls: { flexDirection: 'row', alignItems: 'stretch', gap: 8, paddingTop: 4 },
  control: { minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 6, paddingVertical: 10 },
  primary: { flex: 3, flexDirection: 'row', borderRadius: 40, backgroundColor: c.primary },
  side: { flex: 1, borderRadius: 12, backgroundColor: c.surface },
  markerButton: { flexDirection: 'row', borderRadius: 8, backgroundColor: c.high, minHeight: 44 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingHorizontal: 8 },
  note: { color: c.muted, fontSize: 12, lineHeight: 18 },
});
