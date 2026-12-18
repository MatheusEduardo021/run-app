import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useFocusedQuery } from '@/hooks/useFocusedQuery';
import { listActivitiesBetween } from '@/services/database/activityRepository';
import { getWeeklyGoal } from '@/services/database/goalRepository';
import { addDays, startOfWeek } from '@/utils/date';
import { computeGoalProgress, type GoalProgress } from './goalProgress';

/** Meta semanal + progresso da semana atual (null se não houver meta). */
export function useWeeklyGoal(now: number) {
  const db = useSQLiteContext();
  const loader = useCallback(async (): Promise<GoalProgress | null> => {
    const goal = await getWeeklyGoal(db);
    if (!goal) return null;
    const weekStart = startOfWeek(now);
    const activities = await listActivitiesBetween(db, weekStart, addDays(weekStart, 7));
    return computeGoalProgress(goal, activities);
  }, [db, now]);
  return useFocusedQuery(loader);
}
