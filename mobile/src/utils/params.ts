/**
 * Parâmetros de rota chegam como texto (ou lista de textos).
 * Converte para um id numérico válido, ou null se for inválido.
 */
export function parseIdParam(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Converte a chave de dia "2026-12-17" (vinda da rota) no início daquele dia,
 * no fuso do iPhone. Retorna null se o texto não for uma data válida.
 */
export function parseDayParam(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const match = raw ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw) : null;
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = new Date(year, month, day);
  const isValid = date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
  return isValid ? date.getTime() : null;
}
