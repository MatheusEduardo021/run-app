import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo } from 'react';

import { useFocusedQuery } from '@/hooks/useFocusedQuery';
import { listActivitiesBetween } from '@/services/database/activityRepository';
import { buildDailyTotals, periodRange, sumTotals, type DailyTotals, type Period, type Totals } from './aggregate';

export type PeriodStatistics = {
  start: number;
  end: number;
  days: DailyTotals[];
  totals: Totals;
  isLoading: boolean;
  error: Error | null;
};

/** Busca as corridas de uma semana/mês no banco e calcula os totais. */
export function usePeriodStatistics(period: Period, anchor: number): PeriodStatistics {
  const db = useSQLiteContext();
  const { start, end } = useMemo(() => periodRange(period, anchor), [period, anchor]);

  const loader = useCallback(() => listActivitiesBetween(db, start, end), [db, start, end]);
  const { data: activities = [], isLoading, error } = useFocusedQuery(loader);

  const days = useMemo(() => buildDailyTotals(activities, start, end), [activities, start, end]);
  const totals = useMemo(() => sumTotals(activities), [activities]);

  return { start, end, days, totals, isLoading, error };
}
