import { Directory, File, Paths } from 'expo-file-system';

/**
 * O seletor de fotos devolve um arquivo TEMPORÁRIO, que o iOS pode apagar.
 * Por isso copiamos a imagem escolhida para a pasta de documentos do app,
 * que é permanente, e salvamos esse novo caminho no banco.
 */

const avatarDirectory = () => new Directory(Paths.document, 'avatar');

export async function persistAvatar(temporaryUri: string): Promise<string> {
  const directory = avatarDirectory();
  if (!directory.exists) directory.create();

  const source = new File(temporaryUri);
  const extension = source.extension || '.jpg';
  // Nome com data/hora: evita que o iOS mostre a foto antiga em cache.
  const destination = new File(directory, `avatar-${Date.now()}${extension}`);
  await source.copy(destination);
  return destination.uri;
}

/** Remove fotos antigas, mantendo apenas a atual (se houver). */
export function cleanupAvatars(keepUri: string | null): void {
  const directory = avatarDirectory();
  if (!directory.exists) return;

  for (const entry of directory.list()) {
    if (entry instanceof File && entry.uri !== keepUri) {
      entry.delete();
    }
  }
}
