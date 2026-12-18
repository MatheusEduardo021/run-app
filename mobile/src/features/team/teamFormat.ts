import type { TeamGoal, TeamGoalProgress, TeamPeriod, TeamTargetKind } from '@/types/team';
import { LOCALE } from '@/constants/app';

/** Textos e contas das metas em grupo (funções puras). */

export const MAX_TEAM_MEMBERS = 5;

export const periodLabel = (period: TeamPeriod) => (period === 'week' ? 'Semanal' : 'Mensal');

/** Metros → "30" ou "7,5" (no máximo 1 casa, sem ",0"). */
export const formatKm = (meters: number) =>
  (meters / 1000).toLocaleString(LOCALE, { maximumFractionDigits: 1 });

/** "30 km" ou "6 corridas". */
export function formatTarget(kind: TeamTargetKind, value: number): string {
  if (kind === 'distance') return `${formatKm(value)} km`;
  return `${value} ${value === 1 ? 'corrida' : 'corridas'}`;
}

export const formatGoalTarget = (goal: Pick<TeamGoal, 'target_kind' | 'target_value'>) =>
  formatTarget(goal.target_kind, goal.target_value);

/** Fração do alvo atingida, de 0 a 1. */
export const progressRatio = (value: number, target: number) => (target > 0 ? Math.min(1, value / target) : 0);

/** Contribuição de um membro na unidade do alvo. */
export const memberValue = (kind: TeamTargetKind, member: { distance_m: number; run_count: number }) =>
  kind === 'distance' ? member.distance_m : member.run_count;

/** "2026-12-13" → Date local (meia-noite), sem cair no fuso UTC. */
export function parseDayKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

const shortDay = (key: string) =>
  parseDayKey(key).toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit' });

/** "13/12 a 19/12". */
export const formatPeriodRange = (progress: Pick<TeamGoalProgress, 'period_start' | 'period_end'>) =>
  `${shortDay(progress.period_start)} a ${shortDay(progress.period_end)}`;

/** "qui., 18/12". */
export const formatFeedDate = (key: string) =>
  `${parseDayKey(key).toLocaleDateString(LOCALE, { weekday: 'short' })}, ${shortDay(key)}`;

/** Dias que ainda restam no período, contando hoje. */
export function daysLeft(periodEnd: string, today: Date): number {
  const end = parseDayKey(periodEnd);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1);
}

/** "Faltam 12,5 km · 3 dias" ou "Meta batida!". */
export function remainingLabel(progress: TeamGoalProgress, today: Date): string {
  if (progress.completed) return 'Meta batida! 🎉';
  const missing = progress.group.target_value - progress.total;
  const days = daysLeft(progress.period_end, today);
  const dayText = days === 1 ? 'último dia' : `${days} dias`;
  return `Faltam ${formatTarget(progress.group.target_kind, missing)} · ${dayText}`;
}

/** Mensagem do convite enviada pelo compartilhar do iPhone. */
export const inviteMessage = (goal: Pick<TeamGoal, 'name' | 'invite_code'>, link: string) =>
  `Bora correr juntos no Run! 🏃 Entre na meta "${goal.name}" com o código ${goal.invite_code} ou pelo link: ${link}`;
