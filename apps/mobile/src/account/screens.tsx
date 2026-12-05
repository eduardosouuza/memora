import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { ActivityIndicator, TextInput, View } from 'react-native';
import type { AssistantAnswer, Capture, Memory, Task } from '@memora/contracts';
import { useSessionUser } from '../auth/provider';
import { getSessionGeneration } from '../auth/session';
import { useAppColors } from '../design';
import { Action, AppScreen, Empty, Panel, T } from '../experience/ui';
import { accountClient, accountError } from './client';
import { enableReminderPermission, syncReminders } from './reminders';

export function AccountGate({ children }: { children: ReactNode }) {
  const user = useSessionUser();
  if (!user) return <AppScreen title="Sua conta"><Empty title="Entre para acessar suas memórias" body="Notas, gravações e tarefas ficam vinculadas à sua conta." action="Entrar ou criar conta" onPress={() => router.push('/account')} /></AppScreen>;
  return <View key={`${user.uid}:${getSessionGeneration()}`} style={{ flex: 1 }}>{children}</View>;
}
export function Field({ value, onChange, label, multiline = false }: { value: string; onChange: (s: string) => void; label: string; multiline?: boolean }) {
  const c = useAppColors();
  return <View style={{ gap: 8 }}><T muted>{label}</T><TextInput accessibilityLabel={label} value={value} onChangeText={onChange} multiline={multiline} maxLength={multiline ? 10000 : 2000} placeholderTextColor={c.textSecondary} style={{ color: c.textPrimary, backgroundColor: c.surfaceElevated, borderColor: c.borderStrong, borderWidth: 1, borderRadius: 16, padding: 16, fontSize: 16, minHeight: multiline ? 150 : 52, textAlignVertical: 'top' }} /></View>;
}
function Feedback({ error, busy }: { error: string; busy: boolean }) {
  return <>{busy ? <ActivityIndicator accessibilityLabel="Carregando" /> : null}{error ? <T accessibilityLiveRegion="polite">{error}</T> : null}</>;
}
function useAccountLoad<T>(load: (api: ReturnType<typeof accountClient>) => Promise<T>) {
  const api = useMemo(() => accountClient(), []);
  const [value, setValue] = useState<T>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const ticket = ++generation.current; setBusy(true); setError(''); setValue(undefined);
    try { const result = await load(api); if (ticket === generation.current) setValue(result); }
    catch (e) { if (ticket === generation.current) setError(accountError(e)); }
    finally { if (ticket === generation.current) setBusy(false); }
  }, [api, load]);
  useFocusEffect(useCallback(() => { void refresh(); return () => { generation.current++; }; }, [refresh]));
  return { api, value, setValue, error, setError, busy, setBusy, refresh };
}
const loadLibrary = async (api: ReturnType<typeof accountClient>) => ({ memories: await api.memories(), captures: await api.captures() });
const loadTasks = (api: ReturnType<typeof accountClient>) => api.tasks();
const statusLabels: Record<Capture['status'], string> = { created: 'Aguardando envio', uploading: 'Enviando', queued: 'Na fila de processamento', processing: 'Transcrevendo', ready: 'Pronta', failed: 'Falha no processamento' };

export function AccountHome() {
  const state = useAccountLoad(loadLibrary);
  return <AppScreen title="Seu dia, em contexto." eyebrow="MEMORA"><Action label="Gravar um momento" icon="mic" onPress={() => router.push('/capture')} /><Action label="Criar uma nota" secondary icon="note" onPress={() => router.push('/note')} /><Action label="Consultar minhas memórias" secondary onPress={() => router.push('/assistant')} /><Action label="Revisar tarefas e lembretes" secondary onPress={() => router.push('/tasks')} /><Feedback error={state.error} busy={state.busy} /><T title>Memórias recentes</T>{state.value?.memories.slice(0, 3).map((m) => <Panel key={m.id}><T numberOfLines={3}>{m.content}</T><Action secondary label="Abrir memória" onPress={() => router.push({ pathname: '/memory/[id]', params: { id: m.id } })} /></Panel>)}<Action secondary label="Abrir biblioteca" onPress={() => router.push('/memories')} /></AppScreen>;
}

export function AccountLibrary() {
  const state = useAccountLoad(loadLibrary);
  const [query, setQuery] = useState('');
  const memories = state.value?.memories.filter((m) => m.content.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))) ?? [];
  return <AppScreen title="Memórias" eyebrow="SUA BIBLIOTECA">
    <Action label="Criar nota" icon="note" onPress={() => router.push('/note')} />
    <Field label="Buscar nas memórias" value={query} onChange={setQuery} />
    <Action label="Atualizar biblioteca" secondary disabled={state.busy} onPress={() => void state.refresh()} />
    <Feedback error={state.error} busy={state.busy} />
    {memories.map((m) => <Panel key={m.id}><T numberOfLines={4}>{m.content}</T><T muted>{new Date(m.createdAt).toLocaleString('pt-BR')} · {m.status === 'candidate' ? 'Revisão pendente' : 'Confirmada'}</T><Action secondary label="Abrir memória e fonte" onPress={() => router.push({ pathname: '/memory/[id]', params: { id: m.id } })} /></Panel>)}
    {!state.busy && !state.error && !memories.length ? <Empty title="Nenhuma memória encontrada" body="Crie uma nota ou conclua uma gravação para começar." /> : null}
    {(state.value?.captures ?? []).filter((c) => c.source === 'audio_session').map((c) => <Panel key={c.id}><T>Gravação · {new Date(c.createdAt).toLocaleString('pt-BR')}</T><T muted>{statusLabels[c.status]}</T><Action secondary label="Ver transcrição e status" onPress={() => router.push({ pathname: '/source/[id]', params: { id: c.id } })} /></Panel>)}
  </AppScreen>;
}

export function NoteEditor() {
  const api = useMemo(() => accountClient(), []);
  const [text, setText] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  async function save() {
    if (busy) return; setBusy(true); setError('');
    try { const m = await api.note(text); router.replace({ pathname: '/memory/[id]', params: { id: m.id } }); }
    catch (e) { setError(accountError(e)); } finally { setBusy(false); }
  }
  return <AppScreen title="Nova nota" back><Field label="O que você quer lembrar?" value={text} onChange={setText} multiline /><Feedback error={error} busy={busy} /><Action label="Salvar na minha conta" disabled={busy || !text.trim()} onPress={() => void save()} /><T muted>Se estiver offline, mantenha esta tela aberta e tente salvar novamente.</T></AppScreen>;
}

export function AccountMemory({ id }: { id: string }) {
  const load = useCallback((api: ReturnType<typeof accountClient>) => api.memory(id), [id]);
  const state = useAccountLoad(load);
  const [draft, setDraft] = useState<string | null>(null), [deleting, setDeleting] = useState(false), [confirming, setConfirming] = useState(false);
  const m: Memory | undefined = state.value;
  async function mutate(work: () => Promise<void>) {
    if (state.busy) return; state.setBusy(true); state.setError('');
    try { await work(); } catch (e) { state.setError(accountError(e)); } finally { state.setBusy(false); }
  }
  return <AppScreen title="Sua memória" back><Feedback error={state.error} busy={state.busy} /><Action secondary label="Atualizar" disabled={state.busy} onPress={() => { setDraft(null); void state.refresh(); }} />
    {m ? <>
      {draft === null ? <Panel><T>{m.content}</T><T muted>{m.status === 'candidate' ? 'Candidata: confira a fonte antes de usar.' : 'Confirmada por você.'} · versão {m.version}</T></Panel> : <Field label="Corrigir memória" value={draft} onChange={setDraft} multiline />}
      {draft === null ? <Action label="Editar memória" secondary onPress={() => setDraft(m.content)} /> : <><T muted>A correção preserva a fonte original e remove tarefas derivadas para nova confirmação.</T><Action label="Salvar correção" disabled={state.busy || !draft.trim()} onPress={() => void mutate(async () => { const updated = await state.api.update(id, draft, m.version); state.setValue(updated); setDraft(null); await syncReminders(await state.api.tasks()); })} /><Action secondary label="Cancelar edição" onPress={() => setDraft(null)} /></>}
      {m.evidence.map((e, index) => <Panel key={`${e.sourceId}-${index}`}><T title>Fonte original</T><T>“{e.quote}”</T><Action secondary label="Abrir trecho original" onPress={() => router.push({ pathname: '/source/[id]', params: { id: e.sourceId, segmentId: e.segmentId ?? '' } })} /></Panel>)}
      {!confirming ? <Action label="Transformar em tarefa" onPress={() => setConfirming(true)} /> : <Panel><T>Criar uma tarefa com este texto?</T><T>{m.content}</T><Action label="Confirmar criação da tarefa" disabled={state.busy} onPress={() => void mutate(async () => { await state.api.confirm(id); router.push('/tasks'); })} /><Action secondary label="Cancelar" onPress={() => setConfirming(false)} /></Panel>}
      {!deleting ? <Action secondary label="Excluir memória" onPress={() => setDeleting(true)} /> : <Panel><T>Excluir esta memória e suas tarefas? Para áudio, a gravação original continua disponível até você excluir a fonte.</T><Action label="Confirmar exclusão" disabled={state.busy} onPress={() => void mutate(async () => { await state.api.remove(id); await syncReminders(await state.api.tasks()); router.replace('/memories'); })} /><Action secondary label="Manter memória" onPress={() => setDeleting(false)} /></Panel>}
    </> : null}
  </AppScreen>;
}

export function AccountSource({ id, segmentId }: { id: string; segmentId?: string }) {
  const load = useCallback((api: ReturnType<typeof accountClient>) => api.capture(id), [id]);
  const state = useAccountLoad(load);
  const [deleting, setDeleting] = useState(false);
  return <AppScreen title="Fonte original" back><Feedback error={state.error} busy={state.busy} /><Action secondary label="Atualizar processamento" disabled={state.busy} onPress={() => void state.refresh()} />
    {state.value ? <><T>{statusLabels[state.value.status]}</T>{state.value.segments.map((s) => <Panel key={s.id}><T muted>{s.id === segmentId ? 'Trecho citado · ' : ''}{Math.floor(s.startMs / 60000)}:{String(Math.floor(s.startMs / 1000) % 60).padStart(2, '0')} – {Math.floor(s.endMs / 60000)}:{String(Math.floor(s.endMs / 1000) % 60).padStart(2, '0')}</T><T>{s.text}</T></Panel>)}
      {state.value.status === 'failed' ? <><T>O processamento falhou. O arquivo no servidor não foi tratado como uma transcrição válida.</T><Action label="Tentar transcrever novamente" disabled={state.busy} onPress={() => { state.setBusy(true); void state.api.retryCapture(id).then(state.refresh).catch((e: unknown) => state.setError(accountError(e))).finally(() => state.setBusy(false)); }} /></> : null}
      {deleting ? <Panel><T>Excluir a fonte, o áudio e as memórias e tarefas derivadas?</T><Action label="Confirmar exclusão da fonte" disabled={state.busy} onPress={() => { state.setBusy(true); void state.api.removeCapture(id).then(async () => { await syncReminders(await state.api.tasks()); router.replace('/memories'); }).catch((e: unknown) => state.setError(accountError(e))).finally(() => state.setBusy(false)); }} /><Action secondary label="Cancelar" onPress={() => setDeleting(false)} /></Panel> : <Action secondary label="Excluir fonte e derivados" onPress={() => setDeleting(true)} />}
    </> : null}
  </AppScreen>;
}

export function AccountAssistant() {
  const api = useMemo(() => accountClient(), []);
  const [question, setQuestion] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<AssistantAnswer>();
  const generation = useRef(0);
  async function ask() {
    if (busy) return; const ticket = generation.current;
    setBusy(true); setError(''); setAnswer(undefined);
    try { const result = await api.ask(question); if (ticket === generation.current) setAnswer(result); }
    catch (e) { if (ticket === generation.current) setError(accountError(e)); }
    finally { if (ticket === generation.current) setBusy(false); }
  }
  // Refetching or leaving the screen discards stale quotations after a correction/deletion elsewhere.
  useFocusEffect(useCallback(() => { generation.current++; setAnswer(undefined); setBusy(false); return () => { generation.current++; setAnswer(undefined); }; }, []));
  return <AppScreen title="Vamos lembrar juntos." eyebrow="MEMÓRIAS DA SUA CONTA"><Field label="O que você quer lembrar?" value={question} onChange={setQuestion} /><Action label="Buscar nas minhas memórias" disabled={busy || !question.trim()} onPress={() => void ask()} /><Feedback error={error} busy={busy} /><T muted>Busca por palavras com trechos originais. A resposta não inventa informações além dos registros encontrados.</T>
    {answer ? <Panel><T accessibilityLiveRegion="polite">{answer.answer}</T>{answer.insufficientEvidence ? <T muted>Não há evidência suficiente nos registros recuperados.</T> : null}{answer.citations.map((c, i) => <View key={`${c.sourceId}-${i}`} style={{ gap: 8 }}><T muted>{c.excerpt}</T><Action secondary label="Conferir fonte" onPress={() => router.push({ pathname: '/source/[id]', params: { id: c.sourceId } })} />{c.memoryId ? <Action secondary label="Abrir memória" onPress={() => router.push({ pathname: '/memory/[id]', params: { id: c.memoryId! } })} /> : null}</View>)}</Panel> : null}
  </AppScreen>;
}

export function AccountTasks() {
  const state = useAccountLoad(loadTasks);
  async function update(id: string, patch: { done?: boolean; dueAt?: string | null }) {
    state.setBusy(true); state.setError('');
    try { await state.api.updateTask(id, patch); const tasks = await state.api.tasks(); state.setValue(tasks); await syncReminders(tasks); }
    catch (e) { state.setError(accountError(e)); } finally { state.setBusy(false); }
  }
  return <AppScreen title="Suas tarefas"><Feedback error={state.error} busy={state.busy} /><Action secondary label="Atualizar tarefas" disabled={state.busy} onPress={() => void state.refresh()} /><T muted>Lembretes são notificações locais neste aparelho. Abra o app para sincronizar alterações feitas em outros aparelhos.</T>
    {state.value?.map((t) => <TaskCard key={t.id} task={t} busy={state.busy} update={update} onError={state.setError} />)}
    {!state.busy && !state.error && !state.value?.length ? <Empty title="Nenhuma tarefa confirmada" body="Abra uma memória e escolha Transformar em tarefa." action="Abrir biblioteca" onPress={() => router.push('/memories')} /> : null}
  </AppScreen>;
}
function TaskCard({ task, busy, update, onError }: { task: Task; busy: boolean; update: (id: string, patch: { done?: boolean; dueAt?: string | null }) => Promise<void>; onError: (s: string) => void }) {
  const [date, setDate] = useState('');
  async function schedule() {
    const match = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/.exec(date);
    if (!match) { onError('Informe a data como DD/MM/AAAA HH:mm, no horário do aparelho.'); return; }
    const [, day, month, year, hour, minute] = match;
    const due = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
    if (due.getDate() !== Number(day) || due.getMonth() !== Number(month) - 1 || due.getHours() !== Number(hour) || due.getMinutes() !== Number(minute) || due.getTime() <= Date.now()) { onError('Escolha uma data e hora futuras válidas.'); return; }
    try { await enableReminderPermission(); await update(task.id, { dueAt: due.toISOString() }); }
    catch (e) { onError(e instanceof Error ? e.message : 'Não foi possível ativar notificações.'); }
  }
  return <Panel><T>{task.title}</T><T muted>{task.done ? 'Concluída' : 'Pendente'}{task.dueAt ? ` · ${new Date(task.dueAt).toLocaleString('pt-BR')}` : ''}</T><Action secondary label={task.done ? 'Reabrir tarefa' : 'Concluir tarefa'} disabled={busy} onPress={() => void update(task.id, { done: !task.done })} /><Action secondary label="Ver memória de origem" onPress={() => router.push({ pathname: '/memory/[id]', params: { id: task.memoryId } })} />
    {!task.done ? <><Field label="Lembrar em DD/MM/AAAA HH:mm" value={date} onChange={setDate} /><Action label="Confirmar lembrete neste aparelho" disabled={busy || !date.trim()} onPress={() => void schedule()} />{task.dueAt ? <Action secondary label="Cancelar lembrete" disabled={busy} onPress={() => void update(task.id, { dueAt: null })} /> : null}</> : null}
  </Panel>;
}
