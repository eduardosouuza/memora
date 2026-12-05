import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, Switch, TextInput, View } from 'react-native';
import { AppScreen, Action, Chips, Panel, Section, T, ui } from '../src/experience/ui';
import { useExperience, type Appearance } from '../src/experience/state';
import { Icon, type IconName } from '../src/experience/Icon';
import { useAppColors } from '../src/design';
import { fetchHealth, type HealthState } from '../src/api';
import { useSessionUser } from '../src/auth/provider';

const appearances: Record<string, Appearance> = { Sistema: 'system', Claro: 'light', Escuro: 'dark' };
function Row({ icon, title, body, onPress }: { icon: IconName; title: string; body: string; onPress: () => void }) {
  const c = useAppColors();
  return <Pressable accessibilityRole="button" onPress={onPress} style={[ui.row, { minHeight: 64 }]}><Icon name={icon} color={c.primary} /><View style={{ flex: 1 }}><T style={{ fontWeight: '500' }}>{title}</T><T muted style={{ fontSize: 12 }}>{body}</T></View><Icon name="chevron" color={c.textSecondary} size={18} /></Pressable>;
}
export default function Settings() {
  const user = useSessionUser();
  const c = useAppColors();
  const { demo, setDemo, appearance, setAppearance, captureWindow, setCaptureWindow, resetExamples, storageError } = useExperience();
  const [notice, setNotice] = useState('');
  const [windowStart, setWindowStart] = useState(captureWindow.start);
  const [windowEnd, setWindowEnd] = useState(captureWindow.end);
  const [health, setHealth] = useState<HealthState | 'loading'>('loading');
  const check = useCallback(() => { setHealth('loading'); void fetchHealth(process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').then(setHealth); }, []);
  useEffect(check, [check]);
  return <AppScreen title="Do seu jeito." eyebrow="AJUSTES" back>
    <Panel style={{ backgroundColor: c.surface, borderWidth: 0 }}><Row icon="person" title={user ? 'Minha conta' : 'Entrar ou criar conta'} body={user?.email ?? 'Conecte sua conta para enviar gravações'} onPress={() => router.push('/account')} /></Panel>
    <Section title="Aparência" /><Chips values={Object.keys(appearances)} selected={Object.keys(appearances).find((key) => appearances[key] === appearance) ?? 'Sistema'} onSelect={(value) => { const preference = appearances[value]; if (preference) setAppearance(preference); }} />
    <T muted style={{ fontSize: 12 }}>A preferência fica salva neste aparelho.</T>
    {storageError ? <T accessibilityLiveRegion="polite" style={{ color: c.warning }}>Não foi possível salvar as preferências. As mudanças valem nesta sessão.</T> : null}
    <Section title="Janela de captura" />
    <Panel>
      <View style={ui.row}><View style={{ flex: 1, gap: 4 }}><T style={{ fontWeight: '600' }}>Captura ambiente</T><T muted style={{ fontSize: 13 }}>Sem limite fixo por sessao. A janela define quando a captura pode ficar ativa.</T></View><Switch accessibilityLabel="Ativar janela de captura" value={captureWindow.enabled} onValueChange={(enabled) => setCaptureWindow({ ...captureWindow, enabled })} trackColor={{ false: c.borderStrong, true: c.primary }} thumbColor={c.surfaceElevated} /></View>
      {captureWindow.enabled ? <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
        <TimeField label="Comeca" value={windowStart} onChangeText={setWindowStart} onEndEditing={() => { if (/^([01]\d|2[0-3]):[0-5]\d$/.test(windowStart)) setCaptureWindow({ ...captureWindow, start: windowStart }); else setWindowStart(captureWindow.start); }} />
        <TimeField label="Termina" value={windowEnd} onChangeText={setWindowEnd} onEndEditing={() => { if (/^([01]\d|2[0-3]):[0-5]\d$/.test(windowEnd)) setCaptureWindow({ ...captureWindow, end: windowEnd }); else setWindowEnd(captureWindow.end); }} />
      </View> : null}
      <T muted style={{ fontSize: 12 }}>Exemplo: 08:00-20:00. A alteracao vale para novas sessoes.</T>
    </Panel>
    <Section title="Explore a Memora" />
    <Panel><View style={ui.row}><View style={{ flex: 1, gap: 4 }}><T style={{ fontWeight: '600' }}>Modo demonstração</T><T muted style={{ fontSize: 13 }}>Memórias e tarefas fictícias para conhecer o fluxo.</T></View><Switch accessibilityLabel="Modo demonstração" value={demo} onValueChange={(value) => { setDemo(value); setNotice(''); }} trackColor={{ false: c.borderStrong, true: c.primary }} thumbColor={c.surfaceElevated} /></View>
      {demo ? <><Action label="Restaurar os exemplos" secondary onPress={() => { resetExamples(); setNotice('Favoritos e tarefas de exemplo restaurados.'); }} /><T muted style={{ fontSize: 12 }}>Não altera gravações reais nem dados de uma conta.</T></> : null}
      {notice ? <T accessibilityLiveRegion="polite" style={{ color: c.success }}>{notice}</T> : null}
    </Panel>
    <Panel><Row icon="shield" title="Privacidade e controle" body="Entenda o que fica neste aparelho" onPress={() => router.push('/privacy')} /><View style={{ height: 1, backgroundColor: c.border }} /><Row icon="sparkle" title="Rever boas-vindas" body="Conheça a proposta da Memora" onPress={() => router.push({ pathname: '/', params: { tour: '1' } })} /></Panel>
    <Section title="Conexão" /><Panel><View style={ui.row}>{health === 'loading' ? <ActivityIndicator color={c.primary} accessibilityLabel="Verificando conexão" /> : <Icon name="clock" color={health.kind === 'ok' ? c.success : c.warning} />}<T accessibilityLiveRegion="polite" style={{ flex: 1 }}>{health === 'loading' ? 'Verificando conexão…' : health.kind === 'ok' ? 'Servidor disponível' : health.kind === 'degraded' ? 'Servidor com instabilidade' : 'Sem conexão com o servidor'}</T></View><T muted style={{ fontSize: 13 }}>A demonstração funciona sem conexão. O envio de gravações depende de login e do servidor disponível.</T><Action label="Verificar novamente" secondary disabled={health === 'loading'} onPress={check} /></Panel>
    <T muted style={{ textAlign: 'center', fontSize: 12 }}>Memora · versão de desenvolvimento{ '\n' }Viva o momento. Lembre do que importa.</T>
  </AppScreen>;
}

function TimeField({ label, value, onChangeText, onEndEditing }: { label: string; value: string; onChangeText: (value: string) => void; onEndEditing: () => void }) {
  const c = useAppColors();
  return <View style={{ flex: 1, gap: 6 }}><T muted style={{ fontSize: 12 }}>{label}</T><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} onEndEditing={onEndEditing} keyboardType="numbers-and-punctuation" placeholder="08:00" maxLength={5} style={{ borderWidth: 1, borderColor: c.borderStrong, borderRadius: 14, paddingHorizontal: 14, minHeight: 48, color: c.textPrimary, backgroundColor: c.surfaceElevated, fontSize: 17 }} /></View>;
}
