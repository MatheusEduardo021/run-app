/**
 * Parâmetros de rota chegam como texto (ou lista de textos).
 * Converte para um id numérico válido, ou null se for inválido.
 */
export function parseIdParam(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}
