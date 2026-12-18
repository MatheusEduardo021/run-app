import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useFocusedQuery } from '@/hooks/useFocusedQuery';
import { listActivities } from '@/services/database/activityRepository';

/** Lista de corridas (mais recentes primeiro). `limit` opcional para a Home. */
export function useActivityList(limit?: number) {
  const db = useSQLiteContext();
  const loader = useCallback(() => listActivities(db, limit), [db, limit]);
  return useFocusedQuery(loader);
}
