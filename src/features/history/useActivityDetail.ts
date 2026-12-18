import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useFocusedQuery } from '@/hooks/useFocusedQuery';
import { getActivityDetail } from '@/services/database/activityRepository';

/** Carrega uma corrida com todos os pontos GPS para redesenhar o mapa. */
export function useActivityDetail(activityId: number) {
  const db = useSQLiteContext();
  const loader = useCallback(() => getActivityDetail(db, activityId), [db, activityId]);
  return useFocusedQuery(loader);
}
