import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { onRunSyncRequested, syncRuns } from './runSync';

/**
 * Mantém as corridas sincronizadas com as metas em grupo:
 * ao entrar na conta, ao voltar para o app e quando uma corrida é salva ou apagada.
 * Falhas (sem internet, API fora do ar) são ignoradas: a fila tenta de novo depois.
 */
export function useRunSync(): void {
  const db = useSQLiteContext();
  const { session } = useAuth();
  const token = session?.token ?? null;
  const running = useRef(false);
  const again = useRef(false);

  useEffect(() => {
    if (!token) return;

    const run = async () => {
      // Pedido durante uma sincronização: roda de novo no fim, para não perder a corrida nova.
      if (running.current) {
        again.current = true;
        return;
      }
      running.current = true;
      try {
        do {
          again.current = false;
          await syncRuns(db, token);
        } while (again.current);
      } catch (error) {
        console.info('[Run] Sincronização das corridas adiada', error);
      } finally {
        running.current = false;
      }
    };

    void run();
    const unsubscribe = onRunSyncRequested(() => void run());
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void run();
    });
    return () => {
      unsubscribe();
      appState.remove();
    };
  }, [db, token]);
}
