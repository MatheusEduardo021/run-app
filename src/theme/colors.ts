/**
 * Paleta de cores do Run!
 *
 * Identidade visual 100% verde (pedido do Matheus):
 * - Verde-energia (primary #45EE48): o verde do corredor do logo e do botão
 *   GO!. É a cor BASE: botões, seleções, gráfico, calendário.
 * - Verde-floresta (brandDeep): o "escuro" da marca. Substitui o antigo
 *   azul-marinho em contornos, selos do logo, item selecionado e textos.
 * - Verde-escuro (primaryDark): verde legível sobre branco, para ícones,
 *   links e o percurso no mapa.
 * - Fundos em verde-menta bem claro e cinzas puxados para o verde.
 *
 * Nenhuma tela deve usar códigos de cor "soltos": sempre importe daqui.
 */
export const colors = {
  /** Verde muito escuro: contornos, selos do logo, itens selecionados. */
  brandDeep: '#0B3B1E',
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

  background: '#EEF7EF',
  surface: '#FFFFFF',
  surfaceMuted: '#F3F9F4',
  border: '#DCEBDF',

  /** Textos em verde quase preto: legíveis e ainda "da família" verde. */
  textPrimary: '#0F2A18',
  textSecondary: '#4F6656',
  textMuted: '#8FA596',
  /** Texto sobre o verde-energia: verde-floresta. */
  textOnPrimary: '#0B3B1E',
  textOnAccent: '#0B3B1E',
  /** Texto sobre fundos escuros (vermelho, verde-floresta). */
  textOnDark: '#FFFFFF',

  success: '#12812A',
  warning: '#D99A21',
  danger: '#D2483F',

  /** Percurso no mapa em verde escuro (legível sobre o mapa), chegada vermelha. */
  routeLine: '#12A833',
  routeStart: '#0B3B1E',
  routeEnd: '#D2483F',
} as const;

export type ColorName = keyof typeof colors;
