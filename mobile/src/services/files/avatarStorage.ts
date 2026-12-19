import { Directory, File, Paths } from 'expo-file-system';

/**
 * O seletor de fotos devolve um arquivo TEMPORÁRIO, que o iOS pode apagar.
 * Por isso copiamos a imagem escolhida para a pasta de documentos do app,
 * que é permanente.
 *
 * No banco guardamos só o NOME do arquivo (ex.: "avatar-1734567890.jpg"), não o caminho
 * completo: o caminho da pasta do app muda a cada reinstalação (Sideloadly), e um caminho
 * salvo ficaria apontando para uma pasta que não existe mais.
 */

const AVATAR_PREFIX = 'avatar-';

const avatarDirectory = () => new Directory(Paths.document, 'avatar');

export async function persistAvatar(temporaryUri: string): Promise<string> {
  const directory = avatarDirectory();
  if (!directory.exists) directory.create();

  const source = new File(temporaryUri);
  const extension = source.extension || '.jpg';
  // Nome com data/hora: evita que o iOS mostre a foto antiga em cache.
  const destination = new File(directory, `${AVATAR_PREFIX}${Date.now()}${extension}`);
  await source.copy(destination);
  return destination.uri;
}

const fileName = (uri: string) => uri.split('/').pop() ?? uri;

/**
 * Valor para salvar no banco: só o nome do arquivo, se a foto estiver na pasta do app.
 * Outros endereços (ex.: foto ainda temporária) ficam como estão.
 */
export function toStoredAvatar(uri: string | null): string | null {
  if (!uri) return null;
  const name = fileName(uri);
  return name.startsWith(AVATAR_PREFIX) ? name : uri;
}

/**
 * Do banco para a tela: monta o caminho atual da foto. Também conserta valores antigos,
 * que tinham o caminho completo de uma instalação anterior.
 */
export function resolveStoredAvatar(stored: string | null): string | null {
  if (!stored) return null;
  const name = fileName(stored);
  if (!name.startsWith(AVATAR_PREFIX)) return stored;
  try {
    const file = new File(avatarDirectory(), name);
    return file.exists ? file.uri : null;
  } catch {
    return null;
  }
}

/** Remove fotos antigas, mantendo apenas a atual (se houver). */
export function cleanupAvatars(keepUri: string | null): void {
  const directory = avatarDirectory();
  if (!directory.exists) return;

  for (const entry of directory.list()) {
    // Compara pelo nome: o caminho completo pode mudar entre instalações.
    if (entry instanceof File && (!keepUri || fileName(entry.uri) !== fileName(keepUri))) {
      entry.delete();
    }
  }
}
