import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState, useRef } from 'react';
import { View, Pressable, ScrollView, Animated, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Brand, MemoryMark, useAppColors } from '../src/design';
import { useExperience } from '../src/experience/state';
import { Action, T, ui } from '../src/experience/ui';
import { Icon } from '../src/experience/Icon';

const pages = [
  { label: 'PRESENTE NO AGORA', title: 'Menos na cabeça.\nMais no momento.', body: 'Ideias, conversas e pequenos detalhes. Um espaço para o que você quer lembrar.', card: 'Uma ideia que merece ficar.', note: 'Comece com a sua voz.', icon: 'mic' as const },
  { label: 'LEMBRAR COM CONTEXTO', title: 'A lembrança é boa.\nA fonte é melhor.', body: 'Explore como suas memórias podem se conectar ao momento de onde vieram.', card: 'Onde foi mesmo aquele café?', note: 'Uma lembrança. A fonte ao lado.', icon: 'library' as const },
  { label: 'SEMPRE NO SEU RITMO', title: 'Você escolhe\no que fica.', body: 'A gravação começa com a sua ação. Antes de registrar uma conversa, combine com as outras pessoas.', card: 'Seu momento. Sua escolha.', note: 'Pausar e parar, sempre à mão.', icon: 'shield' as const },
];
export default function Welcome() {
  const c = useAppColors();
  const { welcomed, start } = useExperience();
  const { tour } = useLocalSearchParams<{ tour?: string }>();
  const [step, setStep] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  function go(next: number) {
    Animated.timing(fade, { toValue: 0, duration: 140, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => {
      setStep(next);
      Animated.timing(fade, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    });
  }
  if (welcomed && tour !== '1') return <Redirect href="/today" />;
  const page = pages[step]!;
  function enter(demo: boolean) { start(demo); router.replace('/today'); }
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
    <ScrollView contentContainerStyle={[ui.page, { maxWidth: 560, gap: 30, paddingBottom: 170 }]}>
      <Animated.View style={{ opacity: fade, gap: 30 }}>
      <View style={[ui.row, { justifyContent: 'space-between' }]}><Brand /><Pressable accessibilityRole="button" onPress={() => enter(false)} style={{ minHeight: 48, justifyContent: 'center', padding: 8 }}><T muted>Pular</T></Pressable></View>
      <View style={{ minHeight: 250, borderRadius: 36, padding: 28, backgroundColor: c.surface, justifyContent: 'center', alignItems: 'center', gap: 24 }}>
        <MemoryMark large />
        <View style={{ width: '100%', backgroundColor: c.surfaceElevated, borderRadius: 22, padding: 20, gap: 12 }}>
          <View style={ui.row}><Icon name={page.icon} color={c.primary} /><T muted style={{ fontSize: 12 }}>MEMORA · ILUSTRAÇÃO</T></View>
          <T style={{ fontSize: 21, lineHeight: 29, fontWeight: '500' }}>{page.card}</T><T muted style={{ fontSize: 13 }}>{page.note}</T>
        </View>
      </View>
      <View style={{ gap: 16 }}><T muted style={ui.eyebrow}>{page.label}</T><T title style={{ fontSize: 38, lineHeight: 46, letterSpacing: -1.5 }}>{page.title}</T><T muted style={{ fontSize: 17, lineHeight: 27 }}>{page.body}</T></View>
      </Animated.View>
    </ScrollView>
    <View style={[styles.footer, { backgroundColor: c.background, borderColor: c.border }]}>
      <View accessibilityLabel={`Etapa ${step + 1} de 3`} style={[ui.row, { justifyContent: 'center' }]}>{pages.map((_, i) => <View key={i} style={{ height: 5, width: i === step ? 28 : 8, borderRadius: 5, backgroundColor: i === step ? c.primary : c.border }} />)}</View>
      <Action label={step === 2 ? 'Explorar demonstração' : 'Continuar'} icon="arrow" onPress={() => step === 2 ? enter(true) : go(step + 1)} />
      {step === 2 ? <Action label="Começar sem exemplos" secondary onPress={() => enter(false)} /> : step > 0 ? <Action label="Voltar" secondary onPress={() => go(step - 1)} /> : <T muted style={{ textAlign: 'center', fontSize: 12 }}>Uma experiência em construção. Feita com cuidado.</T>}
      {step === 2 ? <T muted style={{ fontSize: 12, textAlign: 'center' }}>A demonstração usa dados ilustrativos. Não grava áudio nem consulta uma IA real.</T> : null}
    </View>
  </SafeAreaView>;
}

const styles = {
  footer: { borderTopWidth: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 14, gap: 10 },
};
