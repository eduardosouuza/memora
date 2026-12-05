import { router } from 'expo-router';
import { View, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MemoryMark, useAppColors } from '../../src/design';
import { Empty, T, ui } from '../../src/experience/ui';
import { Icon, type IconName } from '../../src/experience/Icon';
import { useExperience } from '../../src/experience/state';
import { demoMemories } from '../../src/experience/model';
import { AccountGate, AccountHome } from '../../src/account/screens';

export default function Today() {
  const { demo } = useExperience();
  return demo ? <DemoToday /> : <AccountGate><AccountHome /></AccountGate>;
}
function DemoToday() {
  const c = useAppColors();
  const { demo, setDemo, tasks, toggleDone, favorites, toggleFavorite } = useExperience();
  const openTasks = demo ? tasks.filter((task) => !task.done) : [];
  const card = { backgroundColor: c.surfaceElevated, borderRadius: 16, padding: 18, gap: 16 } as const;
  const openMemory = (id: string) => router.push({ pathname: '/memory/[id]', params: { id } });
  const shortcuts: { label: string; icon: IconName; route: '/capture' | '/memories' | '/assistant' }[] = [
    { label: 'Gravar conversa', icon: 'mic', route: '/capture' },
    { label: 'Buscar memória', icon: 'search', route: '/memories' },
    { label: 'Perguntar à Memora', icon: 'sparkle', route: '/assistant' },
  ];
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.background }}>
    <View style={[s.header, { borderBottomColor: c.border }]}>
      <View style={ui.row}><MemoryMark /><View><T style={{ fontSize: 22, lineHeight: 27, fontWeight: '600' }}>Memora</T><T muted style={s.small}>Início</T></View></View>
      <View style={[ui.row, { gap: 4 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Buscar memórias" onPress={() => router.push('/memories')} style={s.iconButton}><Icon name="search" color={c.textSecondary} /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Abrir ajustes e perfil" onPress={() => router.push('/settings')} style={[s.iconButton, { backgroundColor: c.primary, borderRadius: 24 }]}><Icon name="person" color={c.textOnPrimary} /></Pressable>
      </View>
    </View>
    <ScrollView contentContainerStyle={s.page}>
      <View style={{ gap: 10 }}>
        <View style={[ui.row, s.between]}><T title style={{ fontSize: 30, lineHeight: 36 }}>Seu dia, em contexto.</T><View style={[s.badge, { backgroundColor: c.surface }]}><T muted style={s.small}>{demo ? 'Demonstração' : 'Seu espaço'}</T></View></View>
        <T muted>{demo ? 'Explore seu resumo, tarefas e memórias de exemplo.' : 'Guarde os momentos. Encontre o que importa.'}</T>
        {demo ? <T muted style={s.small}>Dados ilustrativos · sem conexão com sua conta</T> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {shortcuts.map((item) => <Pressable key={item.route} accessibilityRole="button" onPress={() => router.push(item.route)} style={({ pressed }) => [s.shortcut, { backgroundColor: c.surface, opacity: pressed ? 0.7 : 1 }]}><Icon name={item.icon} color={c.primary} size={18} /><T style={{ fontSize: 13, fontWeight: '500' }}>{item.label}</T></Pressable>)}
      </ScrollView>
      <View style={card}>
        <View style={[ui.row, s.between]}><View style={ui.row}><Icon name="note" color={c.primary} size={19} /><T style={s.label}>RESUMO DIÁRIO</T></View><T muted style={s.small}>{demo ? '24 de outubro · exemplo' : 'Sem registros'}</T></View>
        {demo ? demoMemories.slice(0, 3).map((memory) => <Pressable key={memory.id} accessibilityRole="button" accessibilityLabel={`Abrir fonte: ${memory.title}`} onPress={() => openMemory(memory.id)} style={({ pressed }) => [s.digest, { backgroundColor: c.surface, opacity: pressed ? 0.7 : 1 }]}>
          <Icon name={memory.category === 'Ideias' ? 'sparkle' : memory.category === 'Conversas' ? 'mic' : 'note'} color={c.primary} size={19} />
          <View style={{ flex: 1, gap: 4 }}><T style={s.itemTitle}>{memory.title}</T><T muted style={s.small} numberOfLines={2}>{memory.summary}</T></View><Icon name="chevron" color={c.textSecondary} size={16} />
        </Pressable>) : <View style={{ gap: 12 }}><T muted>As memórias da sua conta ainda não estão conectadas. Explore o resumo com exemplos e fontes.</T><Pressable accessibilityRole="button" onPress={() => setDemo(true)} style={[s.approve, { backgroundColor: c.primary }]}><T style={{ color: c.textOnPrimary, fontWeight: '600' }}>Explorar demonstração</T></Pressable></View>}
      </View>
      {demo && openTasks[0] ? <View style={[card, { backgroundColor: c.surface }]}>
        <View style={[ui.row, s.between]}><View style={ui.row}><Icon name="sparkle" color={c.primary} size={17} /><T muted style={s.label}>PARA REVISAR</T></View><T muted style={s.small}>Exemplo com fonte</T></View>
        <T>Um próximo passo da conversa: <T style={{ fontWeight: '600' }}>{openTasks[0].title}.</T></T>
        <View style={[ui.row, s.between]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Ver memória de origem da tarefa" onPress={() => openMemory(openTasks[0]!.memoryId)} style={[ui.row, { minHeight: 44, gap: 6 }]}><Icon name="mic" size={16} color={c.textSecondary} /><T muted style={s.small}>Ver fonte da conversa</T></Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push('/tasks')} style={[s.approve, { backgroundColor: c.primary }]}><Icon name="tasks" color={c.textOnPrimary} size={17} /><T style={{ color: c.textOnPrimary, fontWeight: '600', fontSize: 13 }}>Revisar tarefa</T></Pressable>
        </View>
      </View> : null}
      <View style={{ gap: 10 }}>
        <View style={[ui.row, s.between]}><View style={[ui.row, { flexWrap: 'wrap', gap: 8 }]}><T title style={s.sectionTitle}>Próximas tarefas</T><View style={[s.badge, { backgroundColor: c.surface }]}><T muted style={s.small}>{openTasks.length} pendentes</T></View></View><Pressable accessibilityRole="button" onPress={() => router.push('/tasks')} style={{ minHeight: 44, justifyContent: 'center' }}><T muted style={s.small}>Ver todas</T></Pressable></View>
        {demo ? tasks.map((task) => <View key={task.id} style={[card, ui.row, { padding: 14, gap: 10 }]}>
          <Pressable accessibilityRole="checkbox" accessibilityLabel={`Concluir: ${task.title}`} accessibilityState={{ checked: task.done }} onPress={() => toggleDone(task.id)} style={s.iconButton}><View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 1, borderColor: task.done ? c.primary : c.border, backgroundColor: task.done ? c.primary : c.surface, alignItems: 'center', justifyContent: 'center' }}>{task.done ? <Icon name="check" color={c.textOnPrimary} size={18} /> : null}</View></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Ver origem: ${task.title}`} onPress={() => openMemory(task.memoryId)} style={[ui.row, { flex: 1, minHeight: 44 }]}><View style={{ flex: 1 }}><T style={{ fontSize: 14, textDecorationLine: task.done ? 'line-through' : 'none', color: task.done ? c.textSecondary : c.textPrimary }}>{task.title}</T><T muted style={s.small}>{task.when}</T></View><Icon name="chevron" color={c.textSecondary} size={18} /></Pressable>
        </View>) : <View style={card}><T muted>As tarefas vinculadas às suas memórias aparecerão aqui.</T></View>}
      </View>
      <View style={{ gap: 12 }}>
        <View style={[ui.row, s.between]}><T title style={s.sectionTitle}>Memórias recentes</T><T muted style={s.small}>{demo ? 'Exemplos locais' : 'Sem memórias'}</T></View>
        {demo ? demoMemories.slice(0, 2).map((memory) => <View key={memory.id} style={card}>
          <View style={[ui.row, s.between]}><View style={[s.badge, ui.row, { gap: 5, backgroundColor: c.surface }]}><Icon name={memory.category === 'Ideias' ? 'sparkle' : 'wave'} color={c.primary} size={14} /><T style={s.small}>{memory.category}</T></View><T muted style={s.small}>{memory.date}</T></View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Abrir memória: ${memory.title}`} onPress={() => openMemory(memory.id)} style={{ minHeight: 44, gap: 6 }}><T style={s.itemTitle}>{memory.title}</T><T>{memory.summary}</T></Pressable>
          <View style={[ui.row, s.between]}><View style={[ui.row, { gap: 6 }]}><Icon name="note" color={c.textSecondary} size={16} /><T muted style={s.small}>Fonte ilustrativa · {memory.duration}</T></View><Pressable accessibilityRole="button" accessibilityLabel={`${favorites.includes(memory.id) ? 'Remover dos' : 'Adicionar aos'} favoritos: ${memory.title}`} accessibilityState={{ selected: favorites.includes(memory.id) }} onPress={() => toggleFavorite(memory.id)} style={[s.iconButton, { borderRadius: 22, backgroundColor: favorites.includes(memory.id) ? c.surface : 'transparent' }]}><Icon name={favorites.includes(memory.id) ? 'check' : 'bookmark'} color={c.primary} size={20} /></Pressable></View>
        </View>) : <Empty title="Sua história começa aqui." body="Comece uma captura autorizada para registrar um momento." action="Nova captura" onPress={() => router.push('/capture')} />}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Abrir captura com consentimento" onPress={() => router.push('/capture')} style={[card, ui.row, { backgroundColor: c.surface }]}><Icon name="shield" color={c.primary} /><View style={{ flex: 1 }}><T style={s.itemTitle}>Você escolhe quando registrar</T><T muted style={s.small}>Abra a captura para revisar o consentimento.</T></View><Icon name="chevron" color={c.textSecondary} size={18} /></Pressable>
    </ScrollView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  header: { width: '100%', maxWidth: 820, alignSelf: 'center', minHeight: 76, paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth },
  page: { width: '100%', maxWidth: 820, alignSelf: 'center', padding: 16, paddingTop: 24, paddingBottom: 32, gap: 24 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  shortcut: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, minHeight: 44, borderRadius: 28 },
  small: { fontSize: 12, lineHeight: 18 },
  label: { fontSize: 12, lineHeight: 18, fontWeight: '600', letterSpacing: 0.6 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  between: { justifyContent: 'space-between', flexWrap: 'wrap' },
  digest: { flexDirection: 'row', alignItems: 'flex-start', borderRadius: 10, padding: 12, gap: 10, minHeight: 64 },
  itemTitle: { fontSize: 14, lineHeight: 21, fontWeight: '600' },
  sectionTitle: { fontSize: 20, lineHeight: 28, letterSpacing: -0.4 },
  approve: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10 },
});
