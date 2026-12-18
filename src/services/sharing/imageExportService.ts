import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

/**
 * Salvar e compartilhar a imagem PNG do resumo da corrida.
 * A imagem em si é gerada pela tela (captura do cartão); aqui só
 * cuidamos das permissões e das APIs do iOS.
 */

export class PermissionDeniedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermissionDeniedError';
  }
}

/** Salva o arquivo na galeria (Fotos). Pede permissão só de "adicionar". */
export async function saveImageToLibrary(fileUri: string): Promise<void> {
  const writeOnly = true;
  const permission = await MediaLibrary.requestPermissionsAsync(writeOnly);
  if (!permission.granted) {
    throw new PermissionDeniedError(
      'O PACE precisa de permissão para adicionar fotos. Você pode liberar em Ajustes > PACE > Fotos.',
    );
  }
  await MediaLibrary.Asset.create(fileUri);
}

/** Abre o menu nativo de compartilhamento do iPhone. */
export async function shareImage(fileUri: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('O compartilhamento não está disponível neste aparelho.');
  }
  await Sharing.shareAsync(fileUri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Compartilhar corrida' });
}
