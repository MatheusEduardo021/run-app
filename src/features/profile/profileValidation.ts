export const NICKNAME_MAX_LENGTH = 24;

/** Retorna uma mensagem de erro, ou null se o nickname for válido. */
export function validateNickname(raw: string): string | null {
  const nickname = raw.trim();
  if (nickname.length === 0) return 'Digite um nome ou nickname.';
  if (nickname.length < 2) return 'Use pelo menos 2 caracteres.';
  if (nickname.length > NICKNAME_MAX_LENGTH) return `Use no máximo ${NICKNAME_MAX_LENGTH} caracteres.`;
  return null;
}

/** Peso é opcional: vazio vira null; valores fora de 25–300 kg são rejeitados. */
export function parseWeight(raw: string): { value: number | null; error: string | null } {
  const text = raw.trim().replace(',', '.');
  if (text.length === 0) return { value: null, error: null };
  const value = Number(text);
  if (!Number.isFinite(value) || value < 25 || value > 300) {
    return { value: null, error: 'Informe um peso entre 25 e 300 kg, ou deixe em branco.' };
  }
  return { value, error: null };
}
