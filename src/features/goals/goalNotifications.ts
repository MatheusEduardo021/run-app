import type { SQLiteDatabase } from 'expo-sqlite';

import { getWeeklyGoal } from '@/services/database/goalRepository';
import { listActivitiesBetween } from '@/services/database/activityRepository';
import { notifyNow, replaceScheduledNotifications, type LocalNotification } from '@/services/notifications/notificationService';
import type { WeeklyGoal } from '@/types/goal';
import { addDays, isSameDay, startOfDay, startOfWeek } from '@/utils/date';
import { computeGoalProgress, formatGoalDistance, isQualifyingRun, runBonusMeters, runsLabel, type GoalProgress } from './goalProgress';

/** Quantos dias à frente deixamos lembretes agendados (o iOS aceita até 64). */
const REMINDER_DAYS_AHEAD = 14;

async function loadWeekProgress(db: SQLiteDatabase, goal: WeeklyGoal, now: number) {
  const weekStart = startOfWeek(now);
  const activities = await listActivitiesBetween(db, weekStart, addDays(weekStart, 7));
  return { activities, progress: computeGoalProgress(goal, activities) };
}

/**
 * Monta os lembretes dos próximos dias, no horário escolhido:
 * - Na semana atual: só se a meta ainda NÃO foi batida, e não no dia em
 *   que você já correu. O texto diz quantas corridas faltam.
 * - Nas semanas seguintes: um lembrete por dia até você abrir o app de novo
 *   (cada vez que o app abre ou uma corrida é salva, a lista é refeita).
 */
function buildReminders(goal: WeeklyGoal, progress: GoalProgress, ranToday: boolean, now: number) {
  const distance = formatGoalDistance(goal.minDistanceMeters);
  const thisWeek = startOfWeek(now);
  const reminders: (LocalNotification & { date: number })[] = [];

  for (let offset = 0; offset < REMINDER_DAYS_AHEAD; offset++) {
    const day = addDays(startOfDay(now), offset);
    const date = new Date(day);
    date.setHours(goal.reminderHour, goal.reminderMinute, 0, 0);
    if (date.getTime() <= now) continue;

    if (startOfWeek(day) === thisWeek) {
      if (progress.completed || (ranToday && isSameDay(day, now))) continue;
      reminders.push({
        date: date.getTime(),
        title: 'Bora correr? 🏃',
        body: `Faltam ${runsLabel(progress.remainingRuns)} de pelo menos ${distance} para a sua meta da semana.`,
      });
    } else {
      reminders.push({
        date: date.getTime(),
        title: 'Hora de correr! 🏃',
        body: `Sua meta: ${runsLabel(goal.runsPerWeek)} de pelo menos ${distance} por semana.`,
      });
    }
  }
  return reminders;
}

/** Refaz os lembretes agendados conforme a meta e o progresso atuais. */
export async function syncGoalReminders(db: SQLiteDatabase, now = Date.now()): Promise<void> {
  const goal = await getWeeklyGoal(db);
  if (!goal || !goal.remindersEnabled) {
    await replaceScheduledNotifications([]);
    return;
  }
  const { activities, progress } = await loadWeekProgress(db, goal, now);
  const ranToday = activities.some((activity) => isSameDay(activity.startedAt, now));
  await replaceScheduledNotifications(buildReminders(goal, progress, ranToday, now));
}

/**
 * Chamado logo depois de salvar uma corrida: avisa se ela valeu para a meta,
 * se teve bônus e se a meta da semana foi batida. Depois refaz os lembretes.
 */
export async function handleRunSavedForGoal(db: SQLiteDatabase, activityId: number): Promise<void> {
  const goal = await getWeeklyGoal(db);
  const week = goal ? await loadWeekProgress(db, goal, Date.now()) : null;
  const run = week?.activities.find((activity) => activity.id === activityId);
  if (goal && week && run && isQualifyingRun(run, goal)) {
    const { progress } = week;
    const bonus = runBonusMeters(run, goal);
    const bonusText = bonus >= 10 ? ` +${formatGoalDistance(bonus)} de bônus!` : '';

    if (progress.qualifyingRuns === goal.runsPerWeek) {
      await notifyNow({
        title: 'Meta da semana batida! 🏆',
        body: `${runsLabel(goal.runsPerWeek)} de ${formatGoalDistance(goal.minDistanceMeters)} concluídas.${bonusText}`,
      });
    } else if (progress.completed) {
      await notifyNow({ title: 'Corrida bônus! ⭐', body: `Você já tinha batido a meta e foi além.${bonusText}` });
    } else {
      await notifyNow({
        title: 'Corrida válida para a meta ✅',
        body: `${progress.qualifyingRuns} de ${goal.runsPerWeek} nesta semana.${bonusText}`,
      });
    }
  }
  await syncGoalReminders(db);
}
