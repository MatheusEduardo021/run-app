import type { SQLiteDatabase } from 'expo-sqlite';

import type { ActivityDetail, ActivityKind, ActivitySummary, NewActivity, TrackPoint } from '@/types/activity';

/** Tudo o que envolve SQL de corridas e pontos GPS fica neste arquivo. */

type ActivityRow = {
  id: number;
  kind: string;
  started_at: number;
  ended_at: number;
  duration_ms: number;
  distance_m: number;
  avg_speed_kmh: number;
  max_speed_kmh: number | null;
  energy_kcal: number;
  point_count: number;
};

type PointRow = {
  segment: number;
  latitude: number;
  longitude: number;
  altitude: number | null;
  accuracy: number | null;
  speed_mps: number | null;
  recorded_at: number;
};

const ACTIVITY_COLUMNS =
  'id, kind, started_at, ended_at, duration_ms, distance_m, avg_speed_kmh, max_speed_kmh, energy_kcal, point_count';

const toKind = (value: string): ActivityKind => (value === 'bike' ? 'bike' : 'run');

const toSummary = (row: ActivityRow): ActivitySummary => ({
  id: row.id,
  kind: toKind(row.kind),
  startedAt: row.started_at,
  endedAt: row.ended_at,
  durationMs: row.duration_ms,
  distanceMeters: row.distance_m,
  averageSpeedKmh: row.avg_speed_kmh,
  maxSpeedKmh: row.max_speed_kmh,
  energyKcal: row.energy_kcal,
  pointCount: row.point_count,
});

const toTrackPoint = (row: PointRow): TrackPoint => ({
  segment: row.segment,
  latitude: row.latitude,
  longitude: row.longitude,
  altitude: row.altitude,
  accuracy: row.accuracy,
  speedMps: row.speed_mps,
  timestamp: row.recorded_at,
});

/**
 * Salva a corrida e todos os pontos numa TRANSAÇÃO EXCLUSIVA:
 * ou tudo é gravado, ou nada é (evita corrida salva sem percurso).
 * Retorna o id gerado para a nova corrida.
 */
export async function insertActivity(db: SQLiteDatabase, activity: NewActivity): Promise<number> {
  let activityId = 0;

  await db.withExclusiveTransactionAsync(async (txn) => {
    const result = await txn.runAsync(
      `INSERT INTO activities
        (kind, started_at, ended_at, duration_ms, distance_m, avg_speed_kmh, max_speed_kmh, energy_kcal, point_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      activity.kind,
      activity.startedAt,
      activity.endedAt,
      Math.round(activity.durationMs),
      activity.distanceMeters,
      activity.averageSpeedKmh,
      activity.maxSpeedKmh,
      activity.energyKcal,
      activity.points.length,
      Date.now(),
    );
    activityId = result.lastInsertRowId;

    // Um "prepared statement" é compilado uma vez e reutilizado para cada
    // ponto: bem mais rápido do que montar um INSERT novo para cada um.
    const insertPoint = await txn.prepareAsync(
      `INSERT INTO activity_points
        (activity_id, seq, segment, latitude, longitude, altitude, accuracy, speed_mps, recorded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    try {
      for (const [index, point] of activity.points.entries()) {
        await insertPoint.executeAsync(
          activityId,
          index,
          point.segment,
          point.latitude,
          point.longitude,
          point.altitude,
          point.accuracy,
          point.speedMps,
          point.timestamp,
        );
      }
    } finally {
      await insertPoint.finalizeAsync();
    }
  });

  return activityId;
}

export async function listActivities(db: SQLiteDatabase, limit?: number): Promise<ActivitySummary[]> {
  const rows = limit
    ? await db.getAllAsync<ActivityRow>(
        `SELECT ${ACTIVITY_COLUMNS} FROM activities ORDER BY started_at DESC LIMIT ?`,
        limit,
      )
    : await db.getAllAsync<ActivityRow>(`SELECT ${ACTIVITY_COLUMNS} FROM activities ORDER BY started_at DESC`);
  return rows.map(toSummary);
}

/** Corridas iniciadas no intervalo [from, to). */
export async function listActivitiesBetween(db: SQLiteDatabase, from: number, to: number): Promise<ActivitySummary[]> {
  const rows = await db.getAllAsync<ActivityRow>(
    `SELECT ${ACTIVITY_COLUMNS} FROM activities WHERE started_at >= ? AND started_at < ? ORDER BY started_at ASC`,
    from,
    to,
  );
  return rows.map(toSummary);
}

export async function getActivityDetail(db: SQLiteDatabase, id: number): Promise<ActivityDetail | null> {
  const row = await db.getFirstAsync<ActivityRow>(`SELECT ${ACTIVITY_COLUMNS} FROM activities WHERE id = ?`, id);
  if (!row) return null;

  const points = await db.getAllAsync<PointRow>(
    `SELECT segment, latitude, longitude, altitude, accuracy, speed_mps, recorded_at
     FROM activity_points WHERE activity_id = ? ORDER BY seq ASC`,
    id,
  );
  return { ...toSummary(row), points: points.map(toTrackPoint) };
}

export type LifetimeTotals = { activityCount: number; distanceMeters: number; durationMs: number };

export async function getLifetimeTotals(db: SQLiteDatabase): Promise<LifetimeTotals> {
  const row = await db.getFirstAsync<{ count: number; distance: number | null; duration: number | null }>(
    'SELECT COUNT(*) AS count, SUM(distance_m) AS distance, SUM(duration_ms) AS duration FROM activities',
  );
  return {
    activityCount: row?.count ?? 0,
    distanceMeters: row?.distance ?? 0,
    durationMs: row?.duration ?? 0,
  };
}

// Corridas já enviadas à API (metas em grupo) entram na fila de exclusão,
// para sumirem também do progresso dos amigos na próxima sincronização.
const QUEUE_SYNCED_DELETION =
  'INSERT OR IGNORE INTO pending_run_deletions (started_at) SELECT started_at FROM activities WHERE synced_at IS NOT NULL';

export async function deleteActivity(db: SQLiteDatabase, id: number): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(`${QUEUE_SYNCED_DELETION} AND id = ?`, id);
    await txn.runAsync('DELETE FROM activities WHERE id = ?', id);
  });
}

/** Apaga TODAS as corridas e pontos (o perfil é mantido). */
export async function deleteAllActivities(db: SQLiteDatabase): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.execAsync(`${QUEUE_SYNCED_DELETION}; DELETE FROM activity_points; DELETE FROM activities;`);
  });
}

// ---------- sincronização com a API (metas em grupo) ----------

/** Corridas ainda não enviadas, iniciadas a partir de `since` (ms). */
export async function listUnsyncedActivities(db: SQLiteDatabase, since: number): Promise<ActivitySummary[]> {
  const rows = await db.getAllAsync<ActivityRow>(
    `SELECT ${ACTIVITY_COLUMNS} FROM activities WHERE synced_at IS NULL AND started_at >= ? ORDER BY started_at LIMIT 200`,
    since,
  );
  return rows.map(toSummary);
}

export async function markActivitiesSynced(db: SQLiteDatabase, startedAts: number[]): Promise<void> {
  if (startedAts.length === 0) return;
  const now = Date.now();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const startedAt of startedAts) {
      await txn.runAsync('UPDATE activities SET synced_at = ? WHERE started_at = ?', now, startedAt);
    }
  });
}

export async function listPendingRunDeletions(db: SQLiteDatabase): Promise<number[]> {
  const rows = await db.getAllAsync<{ started_at: number }>('SELECT started_at FROM pending_run_deletions');
  return rows.map((row) => row.started_at);
}

export async function clearPendingRunDeletion(db: SQLiteDatabase, startedAt: number): Promise<void> {
  await db.runAsync('DELETE FROM pending_run_deletions WHERE started_at = ?', startedAt);
}
