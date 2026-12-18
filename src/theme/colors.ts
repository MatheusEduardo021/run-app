/**
 * Paleta de cores do Run!
 *
 * Identidade visual:
 * - Verde-energia (primary): o verde do corredor do logo e do botão GO!.
 *   É a cor BASE: botões, seleções, gráfico, calendário.
 * - Azul-marinho (navy): texto e ícones SOBRE o verde (branco sobre esse
 *   verde fica ilegível), fundo do ícone e dos selos do logo.
 * - Verde-escuro (primaryDark): verde legível sobre branco, para ícones e links.
 * - Branco e cinza claro neutro: fundos limpos e cartões.
 *
 * Nenhuma tela deve usar códigos de cor "soltos": sempre importe daqui.
 */
export const colors = {
  brandNavy: '#13293D',
  brandGreen: '#45EE48',

  primary: '#45EE48',
  /** Verde escuro: ícones, links e textos verdes sobre fundo branco (contraste 4.5:1). */
  primaryDark: '#12812A',
  primaryLight: '#B4F2B6',
  primarySoft: '#E3FBE4',

  /** Apelidos usados por componentes de ação (GO!, contagem). */
  accent: '#45EE48',
  accentDark: '#12812A',
  accentSoft: '#E3FBE4',

  background: '#F1F4F2',
  surface: '#FFFFFF',
  surfaceMuted: '#F5F7F6',
  border: '#E3E8E5',

  textPrimary: '#13293D',
  textSecondary: '#5F6B78',
  textMuted: '#9AA5B1',
  /** Texto sobre o verde: azul-marinho. */
  textOnPrimary: '#13293D',
  textOnAccent: '#13293D',
  /** Texto sobre fundos escuros (vermelho, marinho). */
  textOnDark: '#FFFFFF',

  success: '#12812A',
  warning: '#D99A21',
  danger: '#D2483F',

  /** O percurso no mapa é azul (pedido do projeto), com início verde e chegada vermelha. */
  routeLine: '#1F6FEB',
  routeStart: '#12812A',
  routeEnd: '#D2483F',
} as const;

export type ColorName = keyof typeof colors;
