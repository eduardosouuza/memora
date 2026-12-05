import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { AppScreen, Chips, Empty, Panel, T, ui } from '../../src/experience/ui';
import { useExperience } from '../../src/experience/state';
import { Icon } from '../../src/experience/Icon';
import { useAppColors } from '../../src/design';
import { AccountGate, AccountTasks } from '../../src/account/screens';

export default function Tasks() {
  const { demo } = useExperience();
  return demo ? <DemoTasks /> : <AccountGate><AccountTasks /></AccountGate>;
}
function DemoTasks() {
  const c = useAppColors();
  const { demo, setDemo, tasks, toggleDone } = useExperience();
  const [tab, setTab] = useState('Pendentes');
  const visible = demo ? tasks.filter((t) => tab === 'Todas' || (tab === 'Concluídas' ? t.done : !t.done)) : [];
  return <AppScreen title="Um passo de cada vez." eyebrow="SUAS TAREFAS">
    <Panel style={{ backgroundColor: c.surface, borderWidth: 0 }}><View style={ui.row}><Icon name="tasks" color={c.primary} size={28} /><View style={{ flex: 1 }}><T title style={{ fontSize: 23 }}>{demo ? `${tasks.filter((t) => !t.done).length} pequenos próximos passos` : 'Menos coisas soltas.'}</T><T muted style={{ fontSize: 13 }}>Com contexto, fica mais fácil começar.</T></View></View></Panel>
    <Chips values={['Pendentes', 'Concluídas', 'Todas']} selected={tab} onSelect={setTab} />
    {visible.map((task) => <Panel key={task.id}><Pressable accessibilityRole="checkbox" accessibilityLabel={task.title} accessibilityState={{ checked: task.done }} onPress={() => toggleDone(task.id)} style={[ui.row, { minHeight: 48 }]}><View style={{ width: 26, height: 26, borderRadius: 9, borderWidth: 1.5, borderColor: task.done ? c.primary : c.borderStrong, backgroundColor: task.done ? c.primary : c.surfaceElevated, alignItems: 'center', justifyContent: 'center' }}>{task.done ? <Icon name="check" size={18} color={c.textOnPrimary} /> : null}</View><View style={{ flex: 1, gap: 4 }}><T style={{ fontWeight: '500', textDecorationLine: task.done ? 'line-through' : 'none' }}>{task.title}</T><T muted style={{ fontSize: 12 }}>{task.when}</T></View></Pressable><Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/memory/[id]', params: { id: task.memoryId } })} style={[ui.row, { minHeight: 44, borderTopWidth: 1, borderColor: c.border, paddingTop: 12 }]}><Icon name="library" color={c.primary} size={15} /><T style={{ color: c.primary, fontSize: 13 }}>Ver memória de origem</T><Icon name="chevron" color={c.primary} size={15} /></Pressable></Panel>)}
    {!visible.length ? <Empty icon="check" title={demo ? 'Tudo tranquilo por aqui.' : 'Um espaço para seus próximos passos.'} body={demo ? 'Não há tarefas neste filtro. Você pode revisar as outras abas.' : 'Explore tarefas ilustrativas ligadas às memórias. A integração com sua conta ainda não está disponível.'} action={demo ? 'Ver todas' : 'Explorar exemplos'} onPress={() => demo ? setTab('Todas') : setDemo(true)} /> : null}
    {demo ? <T muted style={{ fontSize: 12, textAlign: 'center' }}>As marcações são temporárias. Nenhum lembrete ou notificação será enviado.</T> : null}
  </AppScreen>;
}
