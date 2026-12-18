/**
 * Paleta de cores do Run!
 *
 * Identidade visual:
 * - Azul-marinho (navy): a cor de fundo do ícone; transmite confiança.
 * - Azul-aço (primary): cor principal da interface, vinda da referência.
 * - Verde-energia (accent): o verde do corredor do logo; usado com moderação
 *   para AÇÃO e CONQUISTA (botão GO!, dia selecionado, gravação ativa).
 * - Branco e cinza-azulado claro: fundos limpos e cartões.
 *
 * Nenhuma tela deve usar códigos de cor "soltos": sempre importe daqui.
 */
export const colors = {
  brandNavy: '#13293D',
  brandGreen: '#45EE48',

  primary: '#2F6690',
  primaryDark: '#1B3A52',
  primaryLight: '#B8CEDF',
  primarySoft: '#E3ECF3',

  /** Verde do logo: bom sobre fundos escuros. */
  accent: '#45EE48',
  /** Verde mais escuro: legível sobre fundo branco (ícones, textos). */
  accentDark: '#18A034',
  accentSoft: '#E2FBE3',

  background: '#EEF3F7',
  surface: '#FFFFFF',
  surfaceMuted: '#F4F7FA',
  border: '#E2E8EE',

  textPrimary: '#13293D',
  textSecondary: '#5F6B78',
  textMuted: '#9AA5B1',
  textOnPrimary: '#FFFFFF',
  textOnAccent: '#13293D',

  success: '#18A034',
  warning: '#D99A21',
  danger: '#D2483F',

  /** O percurso no mapa é azul (pedido do projeto), com início verde e chegada vermelha. */
  routeLine: '#1F6FEB',
  routeStart: '#18A034',
  routeEnd: '#D2483F',
} as const;

export type ColorName = keyof typeof colors;
