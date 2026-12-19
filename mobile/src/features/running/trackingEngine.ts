import { TRACKING } from '@/constants/tracking';
import type { LocationReading } from '@/services/location/locationService';
import type { ActivityKind, ActivityMetrics, TrackPoint } from '@/types/activity';
import { estimateEnergyKcal } from '@/utils/energy';
import { distanceBetween, metersPerSecondToKmh } from '@/utils/geo';

/**
 * O "cérebro" do rastreamento. São FUNÇÕES PURAS: recebem o estado atual e
 * uma informação nova e devolvem um NOVO estado, sem efeitos colaterais
 * (sem GPS, sem tela, sem banco). Isso torna a lógica fácil de entender
 * e de testar: dado o mesmo estado + a mesma leitura, o resultado é sempre igual.
 */

export type TrackingStatus = 'running' | 'paused';

export type TrackingState = {
  kind: ActivityKind;
  status: TrackingStatus;
  startedAt: number;
  /** Tempo ativo acumulado até a última pausa (ms). */
  accumulatedActiveMs: number;
  /** Quando a contagem foi (re)iniciada; null se pausado. */
  resumedAt: number | null;
  segment: number;
  points: TrackPoint[];
  /** Último ponto aceito no trecho atual (base para medir o próximo passo). */
  anchor: LocationReading | null;
  distanceMeters: number;
  smoothedSpeedMps: number;
  maxSpeedMps: number | null;
  lastReadingAt: number | null;
  lastAccuracy: number | null;
  rejectedReadings: number;
};

export function createTrackingState(now: number, kind: ActivityKind = 'run'): TrackingState {
  return {
    kind,
    status: 'running',
    startedAt: now,
    accumulatedActiveMs: 0,
    resumedAt: now,
    segment: 0,
    points: [],
    anchor: null,
    distanceMeters: 0,
    smoothedSpeedMps: 0,
    maxSpeedMps: null,
    lastReadingAt: null,
    lastAccuracy: null,
    rejectedReadings: 0,
  };
}

export const getActiveDurationMs = (state: TrackingState, now: number) =>
  state.accumulatedActiveMs + (state.resumedAt !== null ? Math.max(0, now - state.resumedAt) : 0);

/** Média móvel exponencial: suaviza a velocidade para não "pular" a cada segundo. */
const smooth = (previous: number, sample: number) =>
  TRACKING.speedSmoothingFactor * sample + (1 - TRACKING.speedSmoothingFactor) * previous;

const isAccurateEnough = (reading: LocationReading) =>
  reading.accuracy !== null && reading.accuracy <= TRACKING.maxAcceptedAccuracyMeters;

/**
 * Filtro de "tremida": parado, o GPS oscila alguns metros. Só contamos um
 * deslocamento se ele for maior que o mínimo E maior que metade do erro
 * informado. Como medimos sempre a partir do último ponto aceito (âncora),
 * passos pequenos reais não se perdem: eles se acumulam até passar do limite.
 */
const minimumStepFor = (reading: LocationReading) =>
  Math.max(TRACKING.minStepMeters, (reading.accuracy ?? 0) * 0.5);

/**
 * Filtro de "parado": mesmo com o celular imóvel, a posição do GPS passeia
 * alguns metros e isso somava distância (ex.: 40 m parado mexendo no app).
 * - Se o GPS informa a velocidade (Doppler, bem confiável), abaixo do mínimo = parado.
 * - Sem velocidade, só aceitamos um passo maior que o próprio erro do GPS.
 */
function isMoving(kind: ActivityKind, reading: LocationReading, stepMeters: number): boolean {
  if (stepMeters < minimumStepFor(reading)) return false;
  if (reading.speedMps !== null) return reading.speedMps >= TRACKING.byKind[kind].minMovingSpeedMps;
  return stepMeters >= Math.max(TRACKING.minStepMeters, reading.accuracy ?? 0);
}

const toTrackPoint = (reading: LocationReading, segment: number): TrackPoint => ({ ...reading, segment });

export function applyReading(state: TrackingState, reading: LocationReading): TrackingState {
  if (state.status !== 'running') return state;

  if (!isAccurateEnough(reading)) {
    return { ...state, rejectedReadings: state.rejectedReadings + 1, lastAccuracy: reading.accuracy };
  }

  const { anchor } = state;
  if (anchor && reading.timestamp <= anchor.timestamp) return state;

  // Primeiro ponto do trecho: só registra a posição de partida.
  if (!anchor) {
    return {
      ...state,
      anchor: reading,
      points: [...state.points, toTrackPoint(reading, state.segment)],
      smoothedSpeedMps: reading.speedMps !== null ? smooth(state.smoothedSpeedMps, reading.speedMps) : state.smoothedSpeedMps,
      lastReadingAt: reading.timestamp,
      lastAccuracy: reading.accuracy,
    };
  }

  const stepMeters = distanceBetween(anchor, reading);
  const stepSeconds = (reading.timestamp - anchor.timestamp) / 1000;
  const impliedSpeed = stepMeters / stepSeconds;

  const limits = TRACKING.byKind[state.kind];

  // Salto impossível (ex.: GPS "teleportou" 200 m em 1 s): descarta.
  if (impliedSpeed > limits.maxPlausibleSpeedMps) {
    return { ...state, rejectedReadings: state.rejectedReadings + 1, lastAccuracy: reading.accuracy };
  }

  const moved = isMoving(state.kind, reading, stepMeters);
  // Preferimos a velocidade do próprio GPS (medida pelo efeito Doppler, mais estável);
  // sem ela, usamos deslocamento ÷ tempo. Parado, a amostra é zero.
  const rawSpeed = reading.speedMps ?? (moved ? impliedSpeed : 0);
  const speedSample = rawSpeed < limits.minMovingSpeedMps ? 0 : Math.min(rawSpeed, limits.maxPlausibleSpeedMps);
  const smoothedSpeedMps = smooth(state.smoothedSpeedMps, speedSample);

  const activeMs = getActiveDurationMs(state, reading.timestamp);
  const canTrackMaxSpeed =
    activeMs >= TRACKING.maxSpeedWarmupMs &&
    reading.accuracy !== null &&
    reading.accuracy <= TRACKING.readyAccuracyMeters;
  const maxSpeedMps = canTrackMaxSpeed ? Math.max(state.maxSpeedMps ?? 0, smoothedSpeedMps) : state.maxSpeedMps;

  const base = {
    ...state,
    smoothedSpeedMps,
    maxSpeedMps,
    lastReadingAt: reading.timestamp,
    lastAccuracy: reading.accuracy,
  };

  if (!moved) return base;

  return {
    ...base,
    anchor: reading,
    distanceMeters: state.distanceMeters + stepMeters,
    points: [...state.points, toTrackPoint(reading, state.segment)],
  };
}

export function pauseTracking(state: TrackingState, now: number): TrackingState {
  if (state.status !== 'running') return state;
  return {
    ...state,
    status: 'paused',
    accumulatedActiveMs: getActiveDurationMs(state, now),
    resumedAt: null,
    smoothedSpeedMps: 0,
  };
}

/** Retomar inicia um NOVO trecho: o percurso não liga a pausa à retomada. */
export function resumeTracking(state: TrackingState, now: number): TrackingState {
  if (state.status !== 'paused') return state;
  return { ...state, status: 'running', resumedAt: now, segment: state.segment + 1, anchor: null };
}

/** Velocidade atual exibida: cai para zero se o GPS parou de mandar movimento. */
export function getCurrentSpeedKmh(state: TrackingState, now: number): number {
  if (state.status !== 'running' || state.lastReadingAt === null) return 0;
  if (now - state.lastReadingAt > TRACKING.stationaryTimeoutMs) return 0;
  return metersPerSecondToKmh(state.smoothedSpeedMps);
}

export function computeMetrics(state: TrackingState, now: number, weightKg: number | null): ActivityMetrics {
  const durationMs = getActiveDurationMs(state, now);
  const hours = durationMs / 3_600_000;
  const averageSpeedKmh = hours > 0 ? state.distanceMeters / 1000 / hours : 0;

  return {
    distanceMeters: state.distanceMeters,
    durationMs,
    averageSpeedKmh,
    maxSpeedKmh: state.maxSpeedMps !== null ? metersPerSecondToKmh(state.maxSpeedMps) : null,
    energyKcal: estimateEnergyKcal(averageSpeedKmh, durationMs, weightKg, state.kind),
  };
}

/** Uma corrida só pode ser salva se tiver ao menos 2 pontos (uma linha). */
export const hasEnoughPoints = (state: TrackingState) => state.points.length >= 2;
