import { useState } from 'react';
import { View, TextInput } from 'react-native';
import { useAppColors } from '../../src/design';
import { AppScreen, Chips, Empty, IconButton, MemoryCard, T, ui } from '../../src/experience/ui';
import { Icon } from '../../src/experience/Icon';
import { useExperience } from '../../src/experience/state';
import { filterMemories } from '../../src/experience/model';
import { AccountGate, AccountLibrary } from '../../src/account/screens';

export default function Memories() {
  const { demo } = useExperience();
  return demo ? <DemoMemories /> : <AccountGate><AccountLibrary /></AccountGate>;
}
function DemoMemories() {
  const c = useAppColors();
  const { demo, setDemo, favorites } = useExperience();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const results = demo ? filterMemories(query, category, favorites, onlyFavorites) : [];
  return <AppScreen title="Memórias" eyebrow="PEQUENOS MOMENTOS, CONECTADOS">
    <View style={{ gap: 8 }}><T muted style={{ fontSize: 13 }}>Buscar nas memórias</T><View style={[ui.row, { borderWidth: 1, borderColor: c.borderStrong, borderRadius: 18, paddingHorizontal: 16, backgroundColor: c.surfaceElevated }]}><Icon name="search" color={c.textSecondary} /><TextInput accessibilityLabel="Buscar nas memórias" placeholder="Um lugar, uma ideia, uma conversa…" placeholderTextColor={c.textSecondary} value={query} onChangeText={setQuery} maxLength={200} returnKeyType="search" style={{ flex: 1, minHeight: 54, color: c.textPrimary, fontSize: 15 }} />{query ? <IconButton name="close" label="Limpar busca" onPress={() => setQuery('')} /> : null}</View></View>
    <Chips values={['Todas', 'Ideias', 'Conversas', 'Pessoal']} selected={category} onSelect={setCategory} />
    <View style={[ui.row, { justifyContent: 'space-between' }]}><T muted accessibilityLiveRegion="polite" style={{ fontSize: 13 }}>{results.length} {results.length === 1 ? 'memória' : 'memórias'}{demo ? ' de exemplo' : ''}</T><IconButton name="bookmark" label={onlyFavorites ? 'Mostrar todas as memórias' : 'Mostrar somente favoritas'} selected={onlyFavorites} onPress={() => setOnlyFavorites(!onlyFavorites)} /></View>
    {results.map((memory) => <MemoryCard memory={memory} key={memory.id} />)}
    {!results.length ? <Empty icon={onlyFavorites ? 'bookmark' : 'library'} title={demo ? 'Ainda não encontramos por aqui.' : 'Um espaço para suas lembranças.'} body={demo ? 'Tente outra palavra, escolha outra categoria ou favorite uma memória.' : 'A biblioteca da sua conta ainda não está conectada. Você pode conhecer a experiência com exemplos.'} action={demo ? 'Limpar filtros' : 'Explorar exemplos'} onPress={() => { if (!demo) setDemo(true); setQuery(''); setCategory('Todas'); setOnlyFavorites(false); }} /> : null}
  </AppScreen>;
}
