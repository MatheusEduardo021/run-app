import { BIKE_MET_BY_SPEED_KMH, DEFAULT_WEIGHT_KG, MET_BY_SPEED_KMH } from '@/constants/energy';
import type { ActivityKind } from '@/types/activity';

const MS_PER_HOUR = 3_600_000;

/** Escolhe o MET da tabela (corrida ou bike) de acordo com a velocidade média. */
export function metForSpeed(speedKmh: number, kind: ActivityKind = 'run'): number {
  const table = kind === 'bike' ? BIKE_MET_BY_SPEED_KMH : MET_BY_SPEED_KMH;
  const band = table.find((entry) => speedKmh <= entry.maxSpeedKmh);
  return band?.met ?? table[table.length - 1].met;
}

/**
 * Estimativa APROXIMADA de energia gasta (kcal).
 * Sempre exibida na interface com o aviso "estimativa".
 */
export function estimateEnergyKcal(
  averageSpeedKmh: number,
  durationMs: number,
  weightKg: number | null,
  kind: ActivityKind = 'run',
): number {
  if (durationMs <= 0 || averageSpeedKmh <= 0) return 0;
  const weight = weightKg ?? DEFAULT_WEIGHT_KG;
  return metForSpeed(averageSpeedKmh, kind) * weight * (durationMs / MS_PER_HOUR);
}
