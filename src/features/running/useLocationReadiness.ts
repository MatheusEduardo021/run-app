import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { TRACKING } from '@/constants/tracking';
import {
  getLocationPermission,
  isLocationServiceEnabled,
  requestLocationPermission,
  watchLocation,
  type StopWatching,
} from '@/services/location/locationService';

/**
 * Verifica, em ordem, tudo que precisa estar OK antes de começar a correr:
 * 1. Serviços de localização ligados no iPhone.
 * 2. Permissão concedida ao PACE.
 * 3. Sinal GPS com precisão suficiente.
 */

export type ReadinessStep =
  | { kind: 'checking' }
  | { kind: 'services-disabled' }
  | { kind: 'permission-needed' }
  | { kind: 'permission-denied' }
  | { kind: 'acquiring-signal'; accuracyMeters: number | null }
  | { kind: 'ready'; accuracyMeters: number };

export type LocationReadiness = {
  step: ReadinessStep;
  isPreciseLocation: boolean;
  requestPermission: () => Promise<void>;
  recheck: () => Promise<void>;
};

export function useLocationReadiness(): LocationReadiness {
  const [step, setStep] = useState<ReadinessStep>({ kind: 'checking' });
  const [isPreciseLocation, setIsPreciseLocation] = useState(true);
  const stopWatchingRef = useRef<StopWatching | null>(null);

  const stopSignalCheck = useCallback(() => {
    stopWatchingRef.current?.();
    stopWatchingRef.current = null;
  }, []);

  const startSignalCheck = useCallback(async () => {
    if (stopWatchingRef.current) return;
    setStep({ kind: 'acquiring-signal', accuracyMeters: null });
    stopWatchingRef.current = await watchLocation(
      (reading) => {
        const accuracy = reading.accuracy;
        if (accuracy !== null && accuracy <= TRACKING.readyAccuracyMeters) {
          setStep({ kind: 'ready', accuracyMeters: accuracy });
        } else {
          setStep({ kind: 'acquiring-signal', accuracyMeters: accuracy });
        }
      },
      (message) => console.warn('[PACE] Erro do GPS na preparação', message),
    );
  }, []);

  const recheck = useCallback(async () => {
    try {
      if (!(await isLocationServiceEnabled())) {
        stopSignalCheck();
        setStep({ kind: 'services-disabled' });
        return;
      }
      const permission = await getLocationPermission();
      setIsPreciseLocation(permission.isPrecise);
      if (permission.state === 'granted') {
        await startSignalCheck();
      } else {
        stopSignalCheck();
        setStep({ kind: permission.state === 'denied' ? 'permission-denied' : 'permission-needed' });
      }
    } catch (error) {
      console.error('[PACE] Falha ao verificar a localização', error);
      setStep({ kind: 'services-disabled' });
    }
  }, [startSignalCheck, stopSignalCheck]);

  const requestPermission = useCallback(async () => {
    const permission = await requestLocationPermission();
    setIsPreciseLocation(permission.isPrecise);
    await recheck();
  }, [recheck]);

  useEffect(() => {
    // Sincroniza com sistemas externos (GPS/permissões); os setState ocorrem após await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void recheck();
    // Se o usuário for aos Ajustes e voltar, verificamos tudo de novo.
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') void recheck();
    });
    return () => {
      subscription.remove();
      stopSignalCheck();
    };
  }, [recheck, stopSignalCheck]);

  return { step, isPreciseLocation, requestPermission, recheck };
}
