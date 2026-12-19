import type { SQLiteDatabase } from 'expo-sqlite';

import {
  clearPendingRunDeletion,
  listPendingRunDeletions,
  listUnsyncedActivities,
  markActivitiesSynced,
} from '@/services/database/activityRepository';
import { deleteRemoteRun, listTeamGoals, uploadRuns } from '@/services/api/teamApi';
import { dayKey } from '@/utils/date';

/**
 * Envio dos resumos de corrida para as metas em grupo.
 *
 * - Só envia se você participa de alguma meta, e só corridas feitas DEPOIS de entrar
 *   (antes disso elas não contam, então nem saem do aparelho).
 * - Só o resumo: início, data local, tipo (corrida/bike), distância e duração. O percurso (GPS) nunca é enviado.
 * - Funciona como fila: o que falhar (sem internet) fica marcado e vai na próxima vez.
 */
export async function syncRuns(db: SQLiteDatabase, token: string): Promise<void> {
  // 1. Exclusões pendentes (corridas apagadas no aparelho que já estavam na API).
  for (const startedAt of await listPendingRunDeletions(db)) {
    await deleteRemoteRun(token, startedAt);
    await clearPendingRunDeletion(db, startedAt);
  }

  // 2. Corridas novas.
  const goals = await listTeamGoals(token);
  if (goals.length === 0) return;
  const since = Math.min(...goals.map((goal) => goal.joined_at_ms));

  const pending = await listUnsyncedActivities(db, since);
  if (pending.length === 0) return;

  const { accepted } = await uploadRuns(
    token,
    pending.map((activity) => ({
      started_at_ms: activity.startedAt,
      local_date: dayKey(activity.startedAt),
      distance_m: activity.distanceMeters,
      duration_ms: Math.round(activity.durationMs),
      kind: activity.kind,
    })),
  );
  await markActivitiesSynced(db, accepted);
}

// Aviso simples "tem corrida nova, sincronize": quem salva a corrida não precisa
// conhecer a sessão nem a API; o layout raiz escuta e chama syncRuns.
type Listener = () => void;
const listeners = new Set<Listener>();

export function requestRunSync(): void {
  listeners.forEach((listener) => listener());
}

export function onRunSyncRequested(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
