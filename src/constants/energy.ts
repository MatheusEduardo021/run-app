/**
 * Estimativa de energia baseada em METs (Compendium of Physical Activities).
 * MET = quantas vezes você gasta mais energia do que em repouso.
 * Fórmula: kcal ≈ MET × peso (kg) × horas. É uma ESTIMATIVA, não uma medição.
 */
export const DEFAULT_WEIGHT_KG = 70;

/** Faixas de velocidade (km/h) e o MET correspondente, em ordem crescente. */
export const MET_BY_SPEED_KMH: readonly { maxSpeedKmh: number; met: number }[] = [
  { maxSpeedKmh: 3.2, met: 2.0 },
  { maxSpeedKmh: 5.6, met: 3.5 },
  { maxSpeedKmh: 7.0, met: 5.0 },
  { maxSpeedKmh: 8.4, met: 8.3 },
  { maxSpeedKmh: 9.7, met: 9.0 },
  { maxSpeedKmh: 10.8, met: 9.8 },
  { maxSpeedKmh: 11.3, met: 10.5 },
  { maxSpeedKmh: 12.9, met: 11.5 },
  { maxSpeedKmh: 14.5, met: 12.3 },
  { maxSpeedKmh: 16.1, met: 12.8 },
  { maxSpeedKmh: Number.POSITIVE_INFINITY, met: 14.5 },
];
