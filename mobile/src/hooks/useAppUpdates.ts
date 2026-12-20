import { usePathname } from 'expo-router';
import * as Updates from 'expo-updates';
import { useEffect, useRef } from 'react';
import { Alert } from '@/utils/alert';


/**
 * Atualização pelo ar (EAS Update).
 *
 * Ao abrir, o app procura uma versão nova e a baixa em segundo plano (config `updates` no app.json).
 * Quando o download termina, perguntamos se pode reiniciar agora. Nunca durante uma corrida:
 * nesse caso a versão nova entra na próxima vez que o app for aberto.
 */
export function useAppUpdates() {
  const { isUpdatePending } = Updates.useUpdates();
  const pathname = usePathname();
  const hasAskedRef = useRef(false);
  const isRunning = pathname.startsWith('/activity');

  useEffect(() => {
    if (!isUpdatePending || isRunning || hasAskedRef.current) return;
    hasAskedRef.current = true;
    Alert.alert('Nova versão do Run!', 'Uma atualização foi baixada. Reiniciar o app agora para usar?', [
      { text: 'Depois', style: 'cancel' },
      {
        text: 'Atualizar',
        onPress: () =>
          void Updates.reloadAsync().catch((error: unknown) => console.warn('[Run] Falha ao aplicar atualização', error)),
      },
    ]);
  }, [isUpdatePending, isRunning]);
}
