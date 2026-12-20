import { useCallback, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { PermissionDeniedError, saveImageToLibrary, shareImage } from '@/services/sharing/imageExportService';
import { Alert } from '@/utils/alert';

type ImageAction = 'save' | 'share';
type ViewInstance = ComponentRef<typeof View>;

/**
 * Transforma o cartão do resumo (um componente na tela) em um arquivo PNG
 * e oferece as ações "salvar na galeria" e "compartilhar".
 *
 * A imagem é uma CAPTURA do próprio cartão: o mapa e os números que você vê
 * são exatamente os que vão para a imagem.
 */
export function useRouteImage(): {
  cardRef: RefObject<ViewInstance | null>;
  busyAction: ImageAction | null;
  saveImage: () => Promise<void>;
  share: () => Promise<void>;
} {
  const cardRef = useRef<ViewInstance>(null);
  const [busyAction, setBusyAction] = useState<ImageAction | null>(null);

  const capture = useCallback(async () => {
    if (!cardRef.current) throw new Error('O cartão da corrida ainda não está pronto.');
    // "tmpfile" grava o PNG em um arquivo temporário e devolve o caminho dele.
    return captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile' });
  }, []);

  const run = useCallback(
    async (action: ImageAction) => {
      setBusyAction(action);
      try {
        const fileUri = await capture();
        if (action === 'save') {
          await saveImageToLibrary(fileUri);
          Alert.alert('Imagem salva', 'O resumo da corrida foi salvo no app Fotos.');
        } else {
          await shareImage(fileUri);
        }
      } catch (error) {
        if (error instanceof PermissionDeniedError) {
          Alert.alert('Permissão necessária', error.message);
        } else {
          console.error(`[Run] Falha ao ${action === 'save' ? 'salvar' : 'compartilhar'} a imagem`, error);
          Alert.alert('Algo deu errado', 'Não foi possível gerar a imagem. Tente novamente.');
        }
      } finally {
        setBusyAction(null);
      }
    },
    [capture],
  );

  return {
    cardRef,
    busyAction,
    saveImage: useCallback(() => run('save'), [run]),
    share: useCallback(() => run('share'), [run]),
  };
}
