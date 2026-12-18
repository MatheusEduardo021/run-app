import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

type QueryState<T> = {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  reload: () => Promise<void>;
};

/**
 * Carrega dados assíncronos (ex.: do SQLite) sempre que a tela ganha foco.
 *
 * Exemplo: ao terminar uma corrida e voltar para a Home, ela recarrega
 * sozinha e já mostra a corrida nova. `loader` deve ser memorizado com
 * useCallback para não recarregar a cada renderização.
 */
export function useFocusedQuery<T>(loader: () => Promise<T>): QueryState<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const requestId = useRef(0);

  const reload = useCallback(async () => {
    // Se duas cargas se sobrepõem, só a mais recente atualiza a tela.
    const currentRequest = ++requestId.current;
    setIsLoading(true);
    try {
      const result = await loader();
      if (currentRequest === requestId.current) {
        setData(result);
        setError(null);
      }
    } catch (caught) {
      if (currentRequest === requestId.current) {
        setError(caught instanceof Error ? caught : new Error(String(caught)));
      }
    } finally {
      if (currentRequest === requestId.current) setIsLoading(false);
    }
  }, [loader]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { data, error, isLoading, reload };
}
