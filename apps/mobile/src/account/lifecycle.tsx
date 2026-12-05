import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useSessionUser } from '../auth/provider';
import { getSessionUser } from '../auth/session';
import { accountClient } from './client';
import { syncReminders } from './reminders';

export function AccountLifecycle() {
  const user = useSessionUser();
  useEffect(() => {
    let live = true;
    // Cancel old account schedules before loading any new account data.
    void syncReminders().catch(() => undefined);
    const refresh = async () => {
      if (!user) return;
      try {
        const tasks = await accountClient().tasks();
        if (live && getSessionUser() === user) await syncReminders(tasks);
      } catch { /* Offline keeps existing current-account schedules. */ }
    };
    void refresh();
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') void refresh(); });
    return () => { live = false; sub.remove(); };
  }, [user]);
  return null;
}
