import type { ActivityKind } from '@/types/activity';

export type RunLiveActivityInput = {
  kind: ActivityKind;
  isPaused: boolean;
  distanceMeters: number;
  /** Tempo ativo (sem pausas) neste momento, em ms. */
  activeDurationMs: number;
};
