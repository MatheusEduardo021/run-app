import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useFocusedQuery } from '@/hooks/useFocusedQuery';
import { getActivityDetail, listActivitiesBetween } from '@/services/database/activityRepository';
import type { ActivityDetail } from '@/types/activity';
import { addDays } from '@/utils/date';

/**
 * Corridas de UM dia, já com os pontos GPS (para desenhar cada percurso).
 * Um dia costuma ter poucas corridas, então carregar os pontos de todas é leve.
 */
export function useDayActivities(dayStart: number) {
  const db = useSQLiteContext();
  const loader = useCallback(async (): Promise<ActivityDetail[]> => {
    const summaries = await listActivitiesBetween(db, dayStart, addDays(dayStart, 1));
    const details = await Promise.all(summaries.map((activity) => getActivityDetail(db, activity.id)));
    return details.filter((detail): detail is ActivityDetail => detail !== null);
  }, [db, dayStart]);
  return useFocusedQuery(loader);
}
