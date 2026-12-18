import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { useFocusedQuery } from '@/hooks/useFocusedQuery';
import { listActivities } from '@/services/database/activityRepository';
import { getWeeklyGoal } from '@/services/database/goalRepository';
import { buildChallengeState } from './challengeRules';

/** Lê todas as corridas e a meta, e calcula pontos, nível, missões e conquistas. */
export function useChallenges(now: number) {
  const db = useSQLiteContext();
  const loader = useCallback(async () => {
    const [activities, goal] = await Promise.all([listActivities(db), getWeeklyGoal(db)]);
    return buildChallengeState(activities, goal, now);
  }, [db, now]);
  return useFocusedQuery(loader);
}
