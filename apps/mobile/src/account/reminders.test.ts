import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '@memora/contracts';
import { setSessionUser } from '../auth/session';

const mocks = vi.hoisted(() => ({
  scheduled: [] as { identifier: string; content: { data: { owner: string; dueAt: string } } }[],
  cancel: vi.fn(), schedule: vi.fn(), presented: vi.fn().mockResolvedValue([]),
}));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-notifications', () => ({
  setNotificationHandler: vi.fn(),
  getAllScheduledNotificationsAsync: async () => mocks.scheduled,
  cancelScheduledNotificationAsync: mocks.cancel,
  scheduleNotificationAsync: mocks.schedule,
  getPresentedNotificationsAsync: mocks.presented,
  dismissNotificationAsync: vi.fn(),
  getPermissionsAsync: async () => ({ granted: true }),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));
import { syncReminders } from './reminders';
const a = { uid: 'a', email: null, getIdToken: async () => 'a' };
const b = { uid: 'b', email: null, getIdToken: async () => 'b' };
const task: Task = { id: 'id', memoryId: 'memory', title: 'conteúdo privado', done: false, dueAt: new Date(Date.now() + 600000).toISOString(), createdAt: new Date().toISOString() };
beforeEach(() => { vi.clearAllMocks(); mocks.scheduled = []; mocks.schedule.mockResolvedValue('id'); setSessionUser(a); });
afterEach(() => setSessionUser(null));
describe('lembretes locais por conta', () => {
  it('preserva agendamento offline e remove tarefas concluídas após sincronizar', async () => {
    mocks.scheduled = [{ identifier: 'memora-id', content: { data: { owner: 'a', dueAt: task.dueAt! } } }];
    await syncReminders(); expect(mocks.cancel).not.toHaveBeenCalled();
    await syncReminders([{ ...task, done: true }]); expect(mocks.cancel).toHaveBeenCalledWith('memora-id');
  });
  it('remove notificações da conta anterior e não expõe texto privado', async () => {
    mocks.scheduled = [{ identifier: 'memora-old', content: { data: { owner: 'b', dueAt: task.dueAt! } } }];
    await syncReminders([task]);
    expect(mocks.cancel).toHaveBeenCalledWith('memora-old');
    expect(JSON.stringify(mocks.schedule.mock.calls)).not.toContain(task.title);
    expect(mocks.schedule.mock.calls[0]![0].content.data.owner).toBe('a');
  });
  it('cancela agendamento que termina depois da troca de conta', async () => {
    mocks.schedule.mockImplementation(async () => { setSessionUser(b); return 'memora-id'; });
    await syncReminders([task]);
    expect(mocks.cancel).toHaveBeenCalledWith('memora-id');
  });
  it('logout cancela somente agendamentos da Memora', async () => {
    mocks.scheduled = [{ identifier: 'memora-id', content: { data: { owner: 'a', dueAt: task.dueAt! } } }, { identifier: 'other', content: { data: { owner: 'a', dueAt: task.dueAt! } } }];
    setSessionUser(null); await syncReminders();
    expect(mocks.cancel).toHaveBeenCalledTimes(1); expect(mocks.cancel).toHaveBeenCalledWith('memora-id');
  });
});
