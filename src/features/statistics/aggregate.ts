import type { ActivitySummary } from '@/types/activity';
import { addDays, addMonths, dayKey, eachDay, startOfMonth, startOfWeek } from '@/utils/date';

/** Funções puras que transformam a lista de corridas em totais por dia/período. */

export type Totals = {
  activityCount: number;
  distanceMeters: number;
  durationMs: number;
  energyKcal: number;
};

export type DailyTotals = Totals & {
  key: string;
  dayStart: number;
};

export type Period = 'week' | 'month';

export const EMPTY_TOTALS: Totals = { activityCount: 0, distanceMeters: 0, durationMs: 0, energyKcal: 0 };

const addToTotals = (totals: Totals, activity: ActivitySummary): Totals => ({
  activityCount: totals.activityCount + 1,
  distanceMeters: totals.distanceMeters + activity.distanceMeters,
  durationMs: totals.durationMs + activity.durationMs,
  energyKcal: totals.energyKcal + activity.energyKcal,
});

export const sumTotals = (activities: ActivitySummary[]): Totals => activities.reduce(addToTotals, EMPTY_TOTALS);

/** Intervalo [start, end) da semana ou do mês que contém `anchor`. */
export function periodRange(period: Period, anchor: number): { start: number; end: number } {
  if (period === 'week') {
    const start = startOfWeek(anchor);
    return { start, end: addDays(start, 7) };
  }
  const start = startOfMonth(anchor);
  return { start, end: addMonths(start, 1) };
}

/** Uma entrada por dia do período, inclusive os dias sem corrida (zerados). */
export function buildDailyTotals(activities: ActivitySummary[], start: number, end: number): DailyTotals[] {
  const byDay = new Map<string, Totals>();
  for (const activity of activities) {
    const key = dayKey(activity.startedAt);
    byDay.set(key, addToTotals(byDay.get(key) ?? EMPTY_TOTALS, activity));
  }
  return eachDay(start, end).map((dayStart) => {
    const key = dayKey(dayStart);
    return { key, dayStart, ...(byDay.get(key) ?? EMPTY_TOTALS) };
  });
}
