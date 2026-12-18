/**
 * Paleta de cores do PACE.
 *
 * Baseada na referência visual: azul-aço como cor principal,
 * fundo azul-acinzentado bem claro e cartões brancos.
 * Nenhuma tela deve usar códigos de cor "soltos": sempre importe daqui.
 */
export const colors = {
  primary: '#336A94',
  primaryDark: '#24506F',
  primaryLight: '#B8CEDF',
  primarySoft: '#E3ECF3',

  background: '#EEF3F7',
  surface: '#FFFFFF',
  surfaceMuted: '#F4F7FA',
  border: '#E2E8EE',

  textPrimary: '#14202B',
  textSecondary: '#5F6B78',
  textMuted: '#9AA5B1',
  textOnPrimary: '#FFFFFF',

  success: '#2E9E6B',
  warning: '#D99A21',
  danger: '#D2483F',

  routeLine: '#1F6FEB',
  routeStart: '#2E9E6B',
  routeEnd: '#D2483F',
} as const;

export type ColorName = keyof typeof colors;
