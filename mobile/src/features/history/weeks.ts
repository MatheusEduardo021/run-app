import { sumTotals, type Totals } from '@/features/statistics/aggregate';
import type { ActivitySummary } from '@/types/activity';
import { addDays, startOfWeek } from '@/utils/date';

/** Funções puras para separar o histórico por semana (domingo a sábado). */

export type WeekGroup = {
  weekStart: number;
  title: string;
  totals: Totals;
  data: ActivitySummary[];
};

const LOCALE = 'pt-BR';
const dayMonth = (timestamp: number) =>
  new Date(timestamp).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' }).replace(/\.$/, '');

/** "13 a 19 de dez" ou, quando a semana vira o mês, "29 de nov a 5 de dez". */
export function formatWeekRange(weekStart: number): string {
  const weekEnd = addDays(weekStart, 6);
  const start = new Date(weekStart);
  const end = new Date(weekEnd);
  if (start.getMonth() === end.getMonth()) return `${start.getDate()} a ${dayMonth(weekEnd)}`;
  return `${dayMonth(weekStart)} a ${dayMonth(weekEnd)}`;
}

/** "Esta semana", "Semana passada" ou o intervalo de datas. */
export function weekTitle(weekStart: number, now: number): string {
  const current = startOfWeek(now);
  if (weekStart === current) return 'Esta semana';
  if (weekStart === startOfWeek(addDays(current, -1))) return 'Semana passada';
  return formatWeekRange(weekStart);
}

/** Agrupa as atividades (já em ordem da mais nova para a mais antiga) por semana. */
export function groupByWeek(activities: ActivitySummary[], now: number): WeekGroup[] {
  const groups: { weekStart: number; data: ActivitySummary[] }[] = [];
  for (const activity of activities) {
    const weekStart = startOfWeek(activity.startedAt);
    const last = groups[groups.length - 1];
    if (last && last.weekStart === weekStart) last.data.push(activity);
    else groups.push({ weekStart, data: [activity] });
  }
  return groups.map((group) => ({
    ...group,
    title: weekTitle(group.weekStart, now),
    totals: sumTotals(group.data),
  }));
}
