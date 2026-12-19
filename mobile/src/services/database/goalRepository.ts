import type { SQLiteDatabase } from 'expo-sqlite';

import type { WeeklyGoal } from '@/types/goal';

/** Única parte do app que sabe o SQL da meta semanal. */

type GoalRow = {
  runs_per_week: number;
  min_distance_m: number;
  reminders_enabled: number;
  reminder_hour: number;
  reminder_minute: number;
  includes_bike: number;
};

export async function getWeeklyGoal(db: SQLiteDatabase): Promise<WeeklyGoal | null> {
  const row = await db.getFirstAsync<GoalRow>(
    'SELECT runs_per_week, min_distance_m, reminders_enabled, reminder_hour, reminder_minute, includes_bike FROM weekly_goal WHERE id = 1',
  );
  if (!row) return null;
  return {
    runsPerWeek: row.runs_per_week,
    minDistanceMeters: row.min_distance_m,
    remindersEnabled: row.reminders_enabled === 1,
    reminderHour: row.reminder_hour,
    reminderMinute: row.reminder_minute,
    includesBike: row.includes_bike === 1,
  };
}

/** Cria ou atualiza a meta (UPSERT). */
export async function saveWeeklyGoal(db: SQLiteDatabase, goal: WeeklyGoal): Promise<void> {
  await db.runAsync(
    `INSERT INTO weekly_goal (id, runs_per_week, min_distance_m, reminders_enabled, reminder_hour, reminder_minute, includes_bike, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       runs_per_week = excluded.runs_per_week,
       min_distance_m = excluded.min_distance_m,
       reminders_enabled = excluded.reminders_enabled,
       reminder_hour = excluded.reminder_hour,
       reminder_minute = excluded.reminder_minute,
       includes_bike = excluded.includes_bike,
       updated_at = excluded.updated_at`,
    goal.runsPerWeek,
    goal.minDistanceMeters,
    goal.remindersEnabled ? 1 : 0,
    goal.reminderHour,
    goal.reminderMinute,
    goal.includesBike ? 1 : 0,
    Date.now(),
  );
}

export async function deleteWeeklyGoal(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM weekly_goal WHERE id = 1');
}
