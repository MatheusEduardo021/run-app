import * as ImagePicker from 'expo-image-picker';
import { useCallback } from 'react';
import { Alert } from '@/utils/alert';


/**
 * Abre a galeria do iPhone para escolher uma foto quadrada.
 * No iOS 14+ o seletor de fotos não precisa de permissão de acesso à galeria,
 * porque o usuário escolhe a foto em uma tela do próprio sistema.
 * Retorna o caminho temporário da foto, ou null se o usuário cancelar.
 */
export function useAvatarPicker() {
  return useCallback(async (): Promise<string | null> => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (result.canceled) return null;
      return result.assets[0]?.uri ?? null;
    } catch (error) {
      console.error('[Run] Erro ao abrir a galeria', error);
      Alert.alert('Não foi possível abrir suas fotos', 'Tente novamente em alguns instantes.');
      return null;
    }
  }, []);
}
