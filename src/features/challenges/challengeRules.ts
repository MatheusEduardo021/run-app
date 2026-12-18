import type { ActivitySummary } from '@/types/activity';
import type { WeeklyGoal } from '@/types/goal';
import { addDays, dayKey, startOfDay, startOfWeek } from '@/utils/date';
import { computeGoalProgress } from '../goals/goalProgress';

/**
 * Regras do "joguinho" de desafios do Run!.
 *
 * Tudo é CALCULADO a partir das corridas reais salvas no iPhone:
 * nada de pontos inventados, e nada a mais para guardar no banco.
 * Se uma corrida é apagada, os pontos dela somem junto (é justo).
 *
 * De onde vêm os pontos:
 * 1. Cada corrida: 10 pontos + 10 por km.
 * 2. Missões da semana (renovam todo domingo).
 * 3. Conquistas (ganhas uma única vez).
 * 4. Com meta semanal: missão "bater a meta" e 10 pontos por km bônus.
 */

export type IconKey = 'run' | 'distance' | 'time' | 'calendar' | 'goal' | 'bonus' | 'trophy' | 'medal' | 'sunrise' | 'moon' | 'energy';

export type Mission = {
  id: string;
  title: string;
  icon: IconKey;
  points: number;
  current: number;
  target: number;
  /** Como mostrar o progresso ("1/2", "4,2/10 km"). */
  progressLabel: string;
  done: boolean;
};

export type Achievement = {
  id: string;
  title: string;
  description: string;
  icon: IconKey;
  points: number;
  unlocked: boolean;
};

export type Level = {
  number: number;
  name: string;
  /** Pontos já feitos dentro deste nível e quantos o nível exige. */
  pointsIntoLevel: number;
  pointsForLevel: number;
};

export type ChallengeState = {
  totalPoints: number;
  level: Level;
  /** Semanas seguidas com pelo menos uma corrida. */
  weekStreak: number;
  missions: Mission[];
  achievements: Achievement[];
};

const km = (meters: number) => meters / 1000;
const decimal = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** Pontos de uma corrida: 10 por participar + 10 por km. */
export const runPoints = (activity: Pick<ActivitySummary, 'distanceMeters'>) =>
  10 + Math.round(km(activity.distanceMeters) * 10);

/** Pontos por km bônus da meta (o que passou da distância mínima). */
const BONUS_POINTS_PER_KM = 10;

// ---------- Níveis ----------

/** Pontos totais para CHEGAR ao nível n: 0, 100, 300, 600, 1000... */
const levelThreshold = (level: number) => (100 * level * (level - 1)) / 2;

const LEVEL_NAMES: { from: number; name: string }[] = [
  { from: 1, name: 'Iniciante' },
  { from: 3, name: 'Corredor' },
  { from: 5, name: 'Corredor dedicado' },
  { from: 7, name: 'Atleta' },
  { from: 10, name: 'Lenda Run!' },
];

export function levelFor(points: number): Level {
  let number = 1;
  while (levelThreshold(number + 1) <= points) number += 1;
  const name = [...LEVEL_NAMES].reverse().find((entry) => number >= entry.from)?.name ?? 'Iniciante';
  return {
    number,
    name,
    pointsIntoLevel: points - levelThreshold(number),
    pointsForLevel: levelThreshold(number + 1) - levelThreshold(number),
  };
}

// ---------- Missões da semana ----------

/** Maior sequência de dias seguidos com corrida dentro da semana. */
function longestDayRun(activities: ActivitySummary[]): number {
  const days = new Set(activities.map((activity) => dayKey(activity.startedAt)));
  const starts = [...new Set(activities.map((activity) => startOfDay(activity.startedAt)))].sort((a, b) => a - b);
  let best = 0;
  for (const start of starts) {
    let length = 1;
    while (days.has(dayKey(addDays(start, length)))) length += 1;
    best = Math.max(best, length);
  }
  return best;
}

export function weeklyMissions(weekActivities: ActivitySummary[], goal: WeeklyGoal | null): Mission[] {
  const runs = weekActivities.length;
  const distance = km(weekActivities.reduce((sum, activity) => sum + activity.distanceMeters, 0));
  const longestMinutes = Math.max(0, ...weekActivities.map((activity) => activity.durationMs / 60000));
  const streakDays = longestDayRun(weekActivities);

  const missions: Mission[] = [
    {
      id: 'runs-2',
      title: 'Corra 2 vezes nesta semana',
      icon: 'run',
      points: 50,
      current: Math.min(runs, 2),
      target: 2,
      progressLabel: `${Math.min(runs, 2)}/2`,
      done: runs >= 2,
    },
    {
      id: 'distance-10',
      title: 'Some 10 km na semana',
      icon: 'distance',
      points: 80,
      current: Math.min(distance, 10),
      target: 10,
      progressLabel: `${decimal(Math.min(distance, 10))}/10 km`,
      done: distance >= 10,
    },
    {
      id: 'long-30',
      title: 'Uma corrida de 30 min ou mais',
      icon: 'time',
      points: 40,
      current: Math.min(longestMinutes, 30),
      target: 30,
      progressLabel: `${Math.floor(Math.min(longestMinutes, 30))}/30 min`,
      done: longestMinutes >= 30,
    },
    {
      id: 'two-days',
      title: 'Corra em 2 dias seguidos',
      icon: 'calendar',
      points: 40,
      current: Math.min(streakDays, 2),
      target: 2,
      progressLabel: `${Math.min(streakDays, 2)}/2 dias`,
      done: streakDays >= 2,
    },
  ];

  if (goal) {
    const progress = computeGoalProgress(goal, weekActivities);
    missions.push({
      id: 'weekly-goal',
      title: 'Bata a sua meta semanal',
      icon: 'goal',
      points: 100,
      current: Math.min(progress.qualifyingRuns, goal.runsPerWeek),
      target: goal.runsPerWeek,
      progressLabel: `${Math.min(progress.qualifyingRuns, goal.runsPerWeek)}/${goal.runsPerWeek}`,
      done: progress.completed,
    });
  }
  return missions;
}

// ---------- Conquistas ----------

function achievementsFor(activities: ActivitySummary[], goalWeeksCompleted: number, bestStreak: number): Achievement[] {
  const totalKm = km(activities.reduce((sum, activity) => sum + activity.distanceMeters, 0));
  const longestKm = km(Math.max(0, ...activities.map((activity) => activity.distanceMeters)));
  const hours = activities.map((activity) => new Date(activity.startedAt).getHours());

  const list: Omit<Achievement, 'unlocked'>[] = [];
  const unlocked = new Map<string, boolean>();
  const add = (achievement: Omit<Achievement, 'unlocked'>, isUnlocked: boolean) => {
    list.push(achievement);
    unlocked.set(achievement.id, isUnlocked);
  };

  add({ id: 'first-run', title: 'Primeira corrida', description: 'Registre sua primeira corrida.', icon: 'run', points: 50 }, activities.length >= 1);
  add({ id: 'run-5k', title: '5 km de uma vez', description: 'Uma corrida com 5 km ou mais.', icon: 'distance', points: 100 }, longestKm >= 5);
  add({ id: 'run-10k', title: '10 km de uma vez', description: 'Uma corrida com 10 km ou mais.', icon: 'medal', points: 200 }, longestKm >= 10);
  add({ id: 'runs-10', title: '10 corridas', description: 'Complete 10 corridas.', icon: 'run', points: 100 }, activities.length >= 10);
  add({ id: 'runs-50', title: '50 corridas', description: 'Complete 50 corridas.', icon: 'trophy', points: 300 }, activities.length >= 50);
  add({ id: 'total-50', title: '50 km no total', description: 'Some 50 km em todas as corridas.', icon: 'distance', points: 150 }, totalKm >= 50);
  add({ id: 'total-100', title: '100 km no total', description: 'Some 100 km em todas as corridas.', icon: 'medal', points: 300 }, totalKm >= 100);
  add({ id: 'streak-4', title: '4 semanas seguidas', description: 'Corra em 4 semanas seguidas.', icon: 'energy', points: 200 }, bestStreak >= 4);
  add({ id: 'early', title: 'Madrugador', description: 'Comece uma corrida antes das 7h.', icon: 'sunrise', points: 50 }, hours.some((hour) => hour < 7));
  add({ id: 'night', title: 'Coruja', description: 'Comece uma corrida depois das 20h.', icon: 'moon', points: 50 }, hours.some((hour) => hour >= 20));
  add({ id: 'goal-first', title: 'Meta batida', description: 'Bata sua meta semanal pela primeira vez.', icon: 'trophy', points: 100 }, goalWeeksCompleted >= 1);

  return list.map((achievement) => ({ ...achievement, unlocked: unlocked.get(achievement.id) ?? false }));
}

// ---------- Estado completo ----------

/** Agrupa as corridas por semana (domingo a sábado). */
function groupByWeek(activities: ActivitySummary[]): Map<number, ActivitySummary[]> {
  const weeks = new Map<number, ActivitySummary[]>();
  for (const activity of activities) {
    const week = startOfWeek(activity.startedAt);
    weeks.set(week, [...(weeks.get(week) ?? []), activity]);
  }
  return weeks;
}

/** Sequências de semanas seguidas com corrida: a atual e a maior de todas. */
function weekStreaks(weeks: Map<number, ActivitySummary[]>, now: number) {
  const sorted = [...weeks.keys()].sort((a, b) => a - b);
  let best = 0;
  let length = 0;
  let previous: number | null = null;
  for (const week of sorted) {
    length = previous !== null && addDays(previous, 7) === week ? length + 1 : 1;
    best = Math.max(best, length);
    previous = week;
  }
  // A sequência atual vale se a última semana com corrida é esta ou a anterior
  // (a semana atual ainda está em andamento, então não "quebra" a sequência).
  const thisWeek = startOfWeek(now);
  const current = previous !== null && (previous === thisWeek || addDays(previous, 7) === thisWeek) ? length : 0;
  return { current, best };
}

export function buildChallengeState(activities: ActivitySummary[], goal: WeeklyGoal | null, now: number): ChallengeState {
  const weeks = groupByWeek(activities);
  const streaks = weekStreaks(weeks, now);

  let points = activities.reduce((sum, activity) => sum + runPoints(activity), 0);
  let goalWeeksCompleted = 0;

  for (const weekActivities of weeks.values()) {
    const missions = weeklyMissions(weekActivities, goal);
    points += missions.filter((mission) => mission.done).reduce((sum, mission) => sum + mission.points, 0);
    if (goal) {
      const progress = computeGoalProgress(goal, weekActivities);
      if (progress.completed) goalWeeksCompleted += 1;
      points += Math.round(km(progress.bonusMeters) * BONUS_POINTS_PER_KM);
    }
  }

  const achievements = achievementsFor(activities, goalWeeksCompleted, streaks.best);
  points += achievements.filter((achievement) => achievement.unlocked).reduce((sum, achievement) => sum + achievement.points, 0);

  return {
    totalPoints: points,
    level: levelFor(points),
    weekStreak: streaks.current,
    missions: weeklyMissions(weeks.get(startOfWeek(now)) ?? [], goal),
    achievements,
  };
}
