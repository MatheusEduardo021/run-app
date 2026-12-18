import { DEFAULT_WEIGHT_KG, MET_BY_SPEED_KMH } from '@/constants/energy';

const MS_PER_HOUR = 3_600_000;

/** Escolhe o MET da tabela de acordo com a velocidade média. */
export function metForSpeed(speedKmh: number): number {
  const band = MET_BY_SPEED_KMH.find((entry) => speedKmh <= entry.maxSpeedKmh);
  return band?.met ?? MET_BY_SPEED_KMH[MET_BY_SPEED_KMH.length - 1].met;
}

/**
 * Estimativa APROXIMADA de energia gasta (kcal).
 * Sempre exibida na interface com o aviso "estimativa".
 */
export function estimateEnergyKcal(averageSpeedKmh: number, durationMs: number, weightKg: number | null): number {
  if (durationMs <= 0 || averageSpeedKmh <= 0) return 0;
  const weight = weightKg ?? DEFAULT_WEIGHT_KG;
  return metForSpeed(averageSpeedKmh) * weight * (durationMs / MS_PER_HOUR);
}
