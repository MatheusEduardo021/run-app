import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';
import { useFocusedQuery } from '@/hooks/useFocusedQuery';
import { getTeamGoalProgress, listTeamGoals } from '@/services/api/teamApi';
import { dayKey } from '@/utils/date';
import { syncRuns } from './runSync';

/**
 * Metas em grupo + progresso do período atual de cada uma.
 * Antes de buscar, envia as corridas pendentes, para o progresso já incluir a última corrida.
 * Recarrega sempre que a tela ganha foco.
 */
export function useTeamGoals() {
  const db = useSQLiteContext();
  const { session } = useAuth();
  const token = session?.token;

  const loader = useCallback(async () => {
    if (!token) return [];
    await syncRuns(db, token).catch((error: unknown) => console.info('[Run] Sincronização adiada', error));
    const goals = await listTeamGoals(token);
    const today = dayKey(Date.now());
    return Promise.all(goals.map((goal) => getTeamGoalProgress(token, goal.id, today)));
  }, [db, token]);

  return useFocusedQuery(loader);
}

/** Progresso de uma meta só (tela de detalhes). */
export function useTeamGoal(id: number | null) {
  const db = useSQLiteContext();
  const { session } = useAuth();
  const token = session?.token;

  const loader = useCallback(async () => {
    if (!token || id === null) return null;
    await syncRuns(db, token).catch((error: unknown) => console.info('[Run] Sincronização adiada', error));
    return getTeamGoalProgress(token, id, dayKey(Date.now()));
  }, [db, token, id]);

  return useFocusedQuery(loader);
}
