import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { AppScreen, Empty, Panel, T, ui } from '../../src/experience/ui';
import { MemoryMark, useAppColors } from '../../src/design';
import { Icon } from '../../src/experience/Icon';
import { useExperience } from '../../src/experience/state';
import { findDemoSources, type DemoMemory } from '../../src/experience/model';
import { AccountGate, AccountAssistant } from '../../src/account/screens';

interface Exchange { question: string; sources: DemoMemory[] }
export default function Assistant() {
  const { demo } = useExperience();
  // Switching demo off discards the entire example conversation.
  return demo ? <AssistantSession key="demo" /> : <AccountGate><AccountAssistant /></AccountGate>;
}
function AssistantSession() {
  const c = useAppColors();
  const { demo, setDemo } = useExperience();
  const { question: suggestedQuestion } = useLocalSearchParams<{ question?: string }>();
  const [question, setQuestion] = useState('');
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => { if (suggestedQuestion) setQuestion(suggestedQuestion.slice(0, 500)); }, [suggestedQuestion]);
  function ask(value: string) {
    const trimmed = value.trim();
    if (!demo || !trimmed) return;
    setExchanges((items) => [...items.slice(-7), { question: trimmed, sources: findDemoSources(trimmed) }]);
    setQuestion('');
  }
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <AppScreen title="Vamos lembrar juntos." eyebrow="ASSISTENTE MEMORA" scrollRef={scrollRef} footer={demo ? <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, borderTopWidth: 1, borderColor: c.border, backgroundColor: c.background, width: '100%', maxWidth: 820, alignSelf: 'center', gap: 7 }}>
      <T muted style={{ fontSize: 12 }}>Pergunte sobre os exemplos</T>
      <View style={[ui.row, { borderWidth: 1, borderColor: c.borderStrong, borderRadius: 24, paddingLeft: 18, paddingRight: 6, backgroundColor: c.surfaceElevated }]}>
        <TextInput accessibilityLabel="Pergunta sobre memórias de exemplo" placeholder="O que você quer lembrar?" placeholderTextColor={c.textSecondary} value={question} onChangeText={setQuestion} maxLength={500} onSubmitEditing={() => ask(question)} returnKeyType="send" style={{ flex: 1, minHeight: 56, fontSize: 15, color: c.textPrimary }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Buscar nos exemplos" accessibilityState={{ disabled: !question.trim() }} disabled={!question.trim()} onPress={() => ask(question)} style={{ width: 46, height: 46, borderRadius: 18, backgroundColor: question.trim() ? c.primary : c.disabledBackground, justifyContent: 'center', alignItems: 'center' }}><Icon name="send" color={question.trim() ? c.textOnPrimary : c.disabledText} size={20} /></Pressable>
      </View><T muted style={{ fontSize: 11, textAlign: 'center', lineHeight: 17 }}>Busca local nos exemplos · sem IA real · nada é enviado</T>
    </View> : undefined}>
      {!demo ? <Empty icon="sparkle" title="Respostas começam com memórias." body="A conexão com sua conta está em desenvolvimento. Explore uma conversa com fontes usando as memórias ilustrativas." action="Explorar demonstração" onPress={() => setDemo(true)} /> : !exchanges.length ? <>
        <View style={{ alignItems: 'center', gap: 22, paddingVertical: 28 }}><MemoryMark large /><T title style={{ textAlign: 'center', fontSize: 25 }}>A lembrança está nos detalhes.</T><T muted style={{ textAlign: 'center', maxWidth: 350 }}>Busque um trecho nos exemplos e abra a fonte para conferir o contexto.</T></View>
        {['Qual era o café?', 'O que comprar para o risoto?', 'Qual foi a ideia do projeto?'].map((prompt) => <Pressable key={prompt} accessibilityRole="button" onPress={() => ask(prompt)} style={[ui.panel, ui.row, { backgroundColor: c.surfaceElevated, borderColor: c.border, paddingVertical: 17 }]}><T style={{ flex: 1 }}>{prompt}</T><Icon name="arrow" color={c.primary} size={18} /></Pressable>)}
      </> : exchanges.map((exchange, index) => <View key={index} style={{ gap: 16 }}>
        <View style={{ backgroundColor: c.primary, padding: 18, borderRadius: 22, borderBottomRightRadius: 6, alignSelf: 'flex-end', maxWidth: '92%' }}><T style={{ color: c.textOnPrimary }}>{exchange.question}</T></View>
        <Panel><View style={ui.row}><Icon name="sparkle" color={c.primary} size={18} /><T style={{ fontWeight: '600' }}>Memora · exemplo</T></View><T accessibilityLiveRegion="polite">{exchange.sources.length ? 'Encontrei estes trechos nos exemplos:' : 'Não encontrei uma fonte para essa pergunta nos exemplos. Tente café, projeto, jantar ou passeio.'}</T>
          {exchange.sources.map((source) => <View key={source.id} style={{ gap: 12 }}><T muted>“{source.quote}”</T><Pressable accessibilityRole="button" accessibilityLabel={`Abrir fonte: ${source.title}`} onPress={() => router.push({ pathname: '/memory/[id]', params: { id: source.id } })} style={[ui.row, { minHeight: 48, backgroundColor: c.surface, padding: 12, borderRadius: 14 }]}><Icon name="library" color={c.primary} size={16} /><T style={{ flex: 1, color: c.primary, fontSize: 13 }}>{source.title}</T><Icon name="chevron" color={c.primary} size={15} /></Pressable></View>)}
        </Panel>
      </View>)}
    </AppScreen>
  </KeyboardAvoidingView>;
}
