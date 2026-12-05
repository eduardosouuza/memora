import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { demoMemories } from '../../src/experience/model';
import { useExperience } from '../../src/experience/state';
import { Action, AppScreen, Chips, Empty, IconButton, Panel, T, ui } from '../../src/experience/ui';
import { Icon } from '../../src/experience/Icon';
import { useAppColors } from '../../src/design';
import { AccountGate, AccountMemory } from '../../src/account/screens';

export default function MemoryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { demo } = useExperience();
  return demo ? <DemoMemoryDetail /> : <AccountGate><AccountMemory key={id} id={id} /></AccountGate>;
}
function DemoMemoryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { demo, favorites, toggleFavorite } = useExperience();
  const c = useAppColors();
  const [tab, setTab] = useState('Resumo');
  const memory = demo ? demoMemories.find((m) => m.id === id) : undefined;
  if (!memory) return <AppScreen title="Memória indisponível" back><Empty title="Este exemplo não está aberto." body="Volte à biblioteca para escolher uma memória. Exemplos só aparecem no modo demonstração." action="Ir para memórias" onPress={() => router.replace('/memories')} /></AppScreen>;
  return <AppScreen title="Uma memória" eyebrow={memory.category.toUpperCase()} back>
    <View style={[ui.row, { justifyContent: 'space-between' }]}><View style={[ui.iconTile, { width: 60, height: 60, borderRadius: 20, backgroundColor: c.surface }]}><Icon name="mic" color={c.primary} size={28} /></View><IconButton name="bookmark" label={favorites.includes(memory.id) ? 'Remover dos favoritos' : 'Favoritar memória'} selected={favorites.includes(memory.id)} onPress={() => toggleFavorite(memory.id)} /></View>
    <T title style={{ fontSize: 34, lineHeight: 42 }}>{memory.title}</T>
    <View style={ui.row}><Icon name="clock" color={c.textSecondary} size={16} /><T muted style={{ fontSize: 13 }}>{memory.date} · {memory.duration} · exemplo</T></View>
    <Chips values={['Resumo', 'Fonte']} selected={tab} onSelect={setTab} />
    {tab === 'Resumo' ? <Panel><T title style={{ fontSize: 20 }}>O que ficou desse momento</T><T>{memory.summary}</T><View style={[ui.row, { flexWrap: 'wrap' }]}>{memory.tags.map((tag) => <View key={tag} style={{ backgroundColor: c.surface, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}><T muted style={{ fontSize: 12 }}>{tag}</T></View>)}</View><Action label="Ver de onde veio" secondary icon="arrow" onPress={() => setTab('Fonte')} /></Panel> : <Panel><View style={ui.row}><Icon name="note" color={c.primary} /><T style={{ fontWeight: '600' }}>Trecho de origem</T></View><T muted style={{ fontSize: 12 }}>Nota de voz ilustrativa · {memory.timestamp}</T><View style={{ borderLeftWidth: 2, borderColor: c.primary, paddingLeft: 18 }}><T style={{ fontSize: 18, lineHeight: 29 }}>“{memory.quote}”</T></View><T muted style={{ fontSize: 12 }}>Transcrição fictícia para explorar o design. Não há áudio associado.</T></Panel>}
    <Action label="Perguntar sobre este exemplo" icon="sparkle" onPress={() => router.push({ pathname: '/assistant', params: { question: `O que lembro sobre ${memory.tags[0]}?` } })} />
  </AppScreen>;
}
