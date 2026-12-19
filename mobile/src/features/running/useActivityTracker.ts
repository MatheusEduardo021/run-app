import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';

import { requestRunSync } from '@/features/team/runSync';
import { insertActivity } from '@/services/database/activityRepository';
import {
  startRunTracking,
  watchLocation,
  type LocationReading,
  type StopWatching,
} from '@/services/location/locationService';
import type { ActivityKind, ActivityMetrics } from '@/types/activity';
import {
  applyReading,
  computeMetrics,
  createTrackingState,
  getCurrentSpeedKmh,
  hasEnoughPoints,
  pauseTracking,
  resumeTracking,
  type TrackingState,
} from './trackingEngine';

/**
 * Hook que conecta o GPS (serviço) ao "cérebro" (trackingEngine) e à tela.
 *
 * - Liga o GPS ao montar a tela e desliga ao sair (privacidade + bateria).
 * - O GPS segue gravando com a tela travada e se recupera sozinho se o sinal cair.
 * - Atualiza um relógio a cada segundo para o cronômetro.
 * - Expõe ações simples para a tela: pause, resume e finish.
 */

type Action =
  | { type: 'reading'; reading: LocationReading }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number };

function reducer(state: TrackingState, action: Action): TrackingState {
  switch (action.type) {
    case 'reading':
      return applyReading(state, action.reading);
    case 'pause':
      return pauseTracking(state, action.now);
    case 'resume':
      return resumeTracking(state, action.now);
  }
}

export type FinishResult = { kind: 'saved'; activityId: number } | { kind: 'not-enough-data' };

export type ActivityTracker = {
  state: TrackingState;
  metrics: ActivityMetrics;
  currentSpeedKmh: number;
  gpsError: string | null;
  pause: () => void;
  resume: () => void;
  finish: () => Promise<FinishResult>;
};

const CLOCK_TICK_MS = 1000;
const GPS_RETRY_MS = 2000;
const GPS_SEARCHING_MESSAGE = 'Sinal do GPS fraco. Procurando de novo…';

export function useActivityTracker(weightKg: number | null, kind: ActivityKind): ActivityTracker {
  const db = useSQLiteContext();
  const [state, dispatch] = useReducer(reducer, undefined, () => createTrackingState(Date.now(), kind));
  const [now, setNow] = useState(() => Date.now());
  const [gpsError, setGpsError] = useState<string | null>(null);
  const stopWatchingRef = useRef<StopWatching | null>(null);
  const stateRef = useRef(state);

  // Guardamos o estado mais recente num ref para o finish() sempre ler o atual.
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Liga o GPS uma única vez e garante que ele seja desligado ao sair.
  useEffect(() => {
    let isMounted = true;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const onReading = (reading: LocationReading) => {
      setGpsError(null);
      dispatch({ type: 'reading', reading });
    };

    const keep = (stop: StopWatching) => {
      if (isMounted) stopWatchingRef.current = stop;
      else stop();
    };

    // Plano B (sem segundo plano): o watch do expo-location morre no primeiro erro,
    // então religamos sozinhos depois de um instante.
    const startForegroundWatch = () => {
      watchLocation(onReading, (message) => {
        console.warn('[Run] GPS caiu, religando', message);
        setGpsError(GPS_SEARCHING_MESSAGE);
        stopWatchingRef.current?.();
        stopWatchingRef.current = null;
        if (isMounted) retryTimer = setTimeout(startForegroundWatch, GPS_RETRY_MS);
      })
        .then(keep)
        .catch((error: unknown) => {
          console.error('[Run] Não foi possível iniciar o GPS', error);
          setGpsError('Não foi possível acessar o GPS. Verifique as permissões de localização.');
        });
    };

    // Plano A: GPS que continua com a tela travada. Erros passageiros (perda de
    // sinal) não desligam o GPS; só avisamos até a próxima leitura chegar.
    startRunTracking({
      onReadings: (readings) => readings.forEach(onReading),
      onError: (message) => {
        console.warn('[Run] Erro passageiro do GPS', message);
        setGpsError(GPS_SEARCHING_MESSAGE);
      },
    })
      .then(keep)
      .catch((error: unknown) => {
        console.warn('[Run] GPS em segundo plano indisponível; usando só com o app aberto', error);
        if (isMounted) startForegroundWatch();
      });

    return () => {
      isMounted = false;
      if (retryTimer) clearTimeout(retryTimer);
      stopWatchingRef.current?.();
      stopWatchingRef.current = null;
    };
  }, []);

  // Relógio da tela: atualiza o cronômetro a cada segundo.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const pause = useCallback(() => dispatch({ type: 'pause', now: Date.now() }), []);
  const resume = useCallback(() => dispatch({ type: 'resume', now: Date.now() }), []);

  const finish = useCallback(async (): Promise<FinishResult> => {
    const endedAt = Date.now();
    const finalState = pauseTracking(stateRef.current, endedAt);
    if (!hasEnoughPoints(finalState)) return { kind: 'not-enough-data' };

    const metrics = computeMetrics(finalState, endedAt, weightKg);
    // Se a gravação falhar, o erro sobe para a tela e o GPS continua ligado,
    // permitindo tentar de novo sem perder a corrida.
    const activityId = await insertActivity(db, {
      ...metrics,
      kind: finalState.kind,
      startedAt: finalState.startedAt,
      endedAt,
      points: finalState.points,
    });

    stopWatchingRef.current?.();
    stopWatchingRef.current = null;
    // Envia o resumo para as metas em grupo (se houver); sem internet, vai depois.
    requestRunSync();
    return { kind: 'saved', activityId };
  }, [db, weightKg]);

  return {
    state,
    metrics: computeMetrics(state, now, weightKg),
    currentSpeedKmh: getCurrentSpeedKmh(state, now),
    gpsError,
    pause,
    resume,
    finish,
  };
}
