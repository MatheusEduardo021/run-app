import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { syncGoalReminders } from './goalNotifications';

/**
 * Sempre que o app abre ou volta para a frente, refaz os lembretes da meta.
 * Assim eles acompanham o progresso real (e param quando a meta é batida).
 */
export function useGoalReminderSync() {
  const db = useSQLiteContext();

  useEffect(() => {
    const sync = () =>
      void syncGoalReminders(db).catch((error: unknown) => console.error('[Run] Falha ao agendar lembretes', error));
    sync();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    return () => subscription.remove();
  }, [db]);
}
