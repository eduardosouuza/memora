import type { Task } from '@memora/contracts';
import { Platform } from 'react-native';
import { getSessionUser } from '../auth/session';

let serial: Promise<unknown> = Promise.resolve();
function exclusive<T>(work: () => Promise<T>): Promise<T> {
  const next = serial.then(work, work); serial = next.catch(() => undefined); return next;
}
export async function enableReminderPermission(): Promise<void> {
  if (Platform.OS === 'web') throw new Error('Lembretes estão disponíveis no app Android/iOS.');
  const n = await import('expo-notifications');
  if (Platform.OS === 'android') await n.setNotificationChannelAsync('memora-reminders', { name: 'Lembretes', importance: n.AndroidImportance.DEFAULT });
  const permission = await n.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Permita notificações nos ajustes do aparelho para receber lembretes.');
}

/** Only app-owned generic notifications; no note text on the lock screen. */
export function syncReminders(tasks?: Task[]): Promise<void> {
  const session = getSessionUser();
  return exclusive(async () => {
    if (Platform.OS === 'web') return;
    const n = await import('expo-notifications');
    n.setNotificationHandler({ handleNotification: async (notification) => {
      const user = getSessionUser();
      const show = !!user && notification.request.content.data?.owner === user.uid;
      return { shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: show, shouldShowList: show };
    } });
    const current = session && getSessionUser() === session;
    const wanted = new Map((current ? tasks ?? [] : []).filter((t) => !t.done && t.dueAt && Date.parse(t.dueAt) > Date.now()).map((t) => [`memora-${t.id}`, t]));
    const scheduled = await n.getAllScheduledNotificationsAsync();
    for (const item of scheduled.filter((i) => i.identifier.startsWith('memora-'))) {
      // No refreshed task list yet: retain current account schedules while offline.
      if (current && tasks === undefined && item.content.data?.owner === session.uid) continue;
      const task = wanted.get(item.identifier);
      if (!task || item.content.data?.owner !== session?.uid || item.content.data?.dueAt !== task.dueAt) await n.cancelScheduledNotificationAsync(item.identifier);
      else wanted.delete(item.identifier);
    }
    for (const item of await n.getPresentedNotificationsAsync()) {
      if (item.request.identifier.startsWith('memora-') && (!current || item.request.content.data?.owner !== session.uid)) await n.dismissNotificationAsync(item.request.identifier);
    }
    if (!current || getSessionUser() !== session || !(await n.getPermissionsAsync()).granted) return;
    for (const [identifier, task] of wanted) {
      if (getSessionUser() !== session) return;
      await n.scheduleNotificationAsync({ identifier, content: { title: 'Memora', body: 'Você tem uma tarefa para revisar.', data: { owner: session.uid, dueAt: task.dueAt, taskId: task.id } }, trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: new Date(task.dueAt!), channelId: 'memora-reminders' } });
      if (getSessionUser() !== session) await n.cancelScheduledNotificationAsync(identifier);
    }
  });
}
