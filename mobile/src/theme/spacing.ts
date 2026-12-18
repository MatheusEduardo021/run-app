/**
 * Escala de espaçamentos e raios de borda.
 *
 * Usar uma escala fixa (4, 8, 12, 16...) em vez de números aleatórios
 * é o que deixa o layout com aparência "profissional" e consistente.
 */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;
