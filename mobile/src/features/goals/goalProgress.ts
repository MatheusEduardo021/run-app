import type { WeeklyGoal } from '@/types/goal';
import type { ActivitySummary } from '@/types/activity';

/**
 * Regras da meta semanal (funções puras, fáceis de testar):
 *
 * - Uma corrida VALE para a meta quando tem pelo menos a distância mínima.
 * - Pedaladas só valem se a meta aceitar bike (`includesBike`).
 * - A meta da semana é batida com `runsPerWeek` corridas válidas.
 * - BÔNUS: tudo o que passar da distância mínima numa corrida válida vira
 *   "km bônus" (ex.: meta de 5 km, correu 6,3 km → +1,3 km de bônus).
 *   Corridas válidas além da meta da semana são "corridas bônus".
 */

export type GoalProgress = {
  goal: WeeklyGoal;
  /** Corridas da semana que atingiram a distância mínima. */
  qualifyingRuns: number;
  remainingRuns: number;
  completed: boolean;
  /** Soma do que passou da distância mínima nas corridas válidas. */
  bonusMeters: number;
  /** Corridas válidas além da meta. */
  extraRuns: number;
};

type GoalActivity = Pick<ActivitySummary, 'distanceMeters' | 'kind'>;

/** A atividade é do tipo que a meta conta? (corrida sempre; pedalada só se a meta aceitar) */
export const countsForGoal = (activity: Pick<ActivitySummary, 'kind'>, goal: WeeklyGoal) =>
  activity.kind === 'run' || goal.includesBike;

export const isQualifyingRun = (activity: GoalActivity, goal: WeeklyGoal) =>
  countsForGoal(activity, goal) && activity.distanceMeters >= goal.minDistanceMeters;

/** Quanto uma corrida passou da distância mínima (0 se não valeu). */
export const runBonusMeters = (activity: GoalActivity, goal: WeeklyGoal) =>
  isQualifyingRun(activity, goal) ? activity.distanceMeters - goal.minDistanceMeters : 0;

export function computeGoalProgress(goal: WeeklyGoal, weekActivities: ActivitySummary[]): GoalProgress {
  const qualifying = weekActivities.filter((activity) => isQualifyingRun(activity, goal));
  const qualifyingRuns = qualifying.length;
  return {
    goal,
    qualifyingRuns,
    remainingRuns: Math.max(0, goal.runsPerWeek - qualifyingRuns),
    completed: qualifyingRuns >= goal.runsPerWeek,
    bonusMeters: qualifying.reduce((sum, activity) => sum + runBonusMeters(activity, goal), 0),
    extraRuns: Math.max(0, qualifyingRuns - goal.runsPerWeek),
  };
}

/** "5 km", "7,5 km": distância mínima legível. */
export const formatGoalDistance = (meters: number) =>
  `${(meters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;

/** "06:45" */
export const formatReminderTime = (hour: number, minute: number) =>
  `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

export const runsLabel = (count: number) => (count === 1 ? '1 corrida' : `${count} corridas`);
