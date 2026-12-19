import type { LiveActivity } from 'expo-widgets';
import { useEffect, useRef, useState } from 'react';

import { formatClock, formatDistanceKm } from '@/utils/format';
import RunActivity, { type RunActivityProps } from './RunLiveActivity';
import type { RunLiveActivityInput } from './types';

/** Intervalo mínimo entre atualizações dos km no painel (o cronômetro anda sozinho). */
const MIN_UPDATE_MS = 5_000;

function toProps({ kind, isPaused, distanceMeters, activeDurationMs }: RunLiveActivityInput): RunActivityProps {
  return {
    title: kind === 'bike' ? 'Pedalada' : 'Corrida',
    symbol: kind === 'bike' ? 'bicycle' : 'figure.run',
    distanceKm: formatDistanceKm(distanceMeters),
    timerStartMs: Date.now() - activeDurationMs,
    pausedElapsed: formatClock(activeDurationMs),
    isPaused,
  };
}

const endQuietly = (activity: LiveActivity<RunActivityProps>) =>
  activity.end('immediate').catch((error: unknown) => console.warn('[Run] Falha ao encerrar o painel', error));

/**
 * Mostra a corrida na tela de bloqueio (Live Activity) enquanto a tela da corrida está aberta.
 * Se o iPhone não permitir (Live Activities desligadas nos Ajustes), a corrida segue normal.
 */
export function useRunLiveActivity(input: RunLiveActivityInput): void {
  const activityRef = useRef<LiveActivity<RunActivityProps> | null>(null);
  const lastSentRef = useRef({ at: 0, distanceKm: '', isPaused: false });
  // Conteúdo inicial do painel (só o do primeiro render é usado para abri-lo).
  const [initialProps] = useState(() => toProps(input));

  // Liga ao abrir a tela da corrida; desliga ao sair (finalizar ou descartar).
  useEffect(() => {
    try {
      // Painéis esquecidos (app fechado no meio de uma corrida) somem antes de abrir um novo.
      RunActivity.getInstances().forEach((old) => void endQuietly(old));
      activityRef.current = RunActivity.start(initialProps);
      lastSentRef.current = { at: Date.now(), distanceKm: initialProps.distanceKm, isPaused: initialProps.isPaused };
    } catch (error) {
      console.warn('[Run] Live Activity indisponível', error);
    }
    return () => {
      const activity = activityRef.current;
      activityRef.current = null;
      if (activity) void endQuietly(activity);
    };
  }, [initialProps]);

  // Atualiza os km (no máximo a cada 5 s) e na hora em que pausa ou retoma.
  const props = toProps(input);
  useEffect(() => {
    const activity = activityRef.current;
    if (!activity) return;
    const last = lastSentRef.current;
    const pauseChanged = props.isPaused !== last.isPaused;
    const kmChanged = props.distanceKm !== last.distanceKm;
    if (!pauseChanged && !(kmChanged && Date.now() - last.at >= MIN_UPDATE_MS)) return;
    lastSentRef.current = { at: Date.now(), distanceKm: props.distanceKm, isPaused: props.isPaused };
    activity.update(props).catch((error: unknown) => console.warn('[Run] Falha ao atualizar o painel', error));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só reage a km/pausa; o resto é derivado.
  }, [props.distanceKm, props.isPaused]);
}
