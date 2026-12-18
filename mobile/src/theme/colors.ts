/**
 * Paleta de cores do Run! (tema escuro, 100% verde)
 *
 * - Verde-energia (primary #45EE48): o verde do corredor do logo e do botão
 *   GO!. É a cor BASE: botões, seleções, gráfico, calendário.
 * - Fundos escuros puxados para o verde: o app inteiro é "dark".
 * - Verde-floresta (brandDeep): selos do logo, contorno do GO!, contagem.
 * - primaryDark: verde de destaque legível sobre o fundo escuro
 *   (ícones, links). O nome ficou por compatibilidade.
 * - Textos claros (quase brancos) sobre o escuro; texto escuro sobre o verde.
 *
 * Nenhuma tela deve usar códigos de cor "soltos": sempre importe daqui.
 */
export const colors = {
  /** Verde muito escuro: selos do logo, contorno do GO!, contagem. */
  brandDeep: '#0B3B1E',
  brandGreen: '#45EE48',

  primary: '#45EE48',
  /** Verde de destaque sobre fundo escuro: ícones, links, contornos. */
  primaryDark: '#5DF260',
  /** Verde médio: barras do gráfico não selecionadas. */
  primaryMuted: '#2C9A38',
  /** Listras do trilho do gráfico. */
  primaryLight: '#1E4A2A',
  /** Fundo esverdeado de chips, ícones e botões secundários. */
  primarySoft: '#173A22',

  /** Apelidos usados por componentes de ação (GO!, contagem). */
  accent: '#45EE48',
  accentDark: '#5DF260',
  accentSoft: '#173A22',

  background: '#07110A',
  /** Pílulas dos dias da semana e o círculo do número dentro delas. */
  /** Fundo escuro semitransparente (anel do GO! sobre o mapa). */
  backgroundScrim: 'rgba(7, 17, 10, 0.55)',
  /** Cores do mapa decorativo atrás do GO!. */
  mapGround: '#0A1A0F',
  mapStreet: '#1A4425',
  mapAvenue: '#21582F',
  mapWater: '#12301C',
  weekPill: '#11261A',
  weekCircle: '#0B1A11',
  surface: '#101F15',
  surfaceMuted: '#18291D',
  border: '#22382A',

  /** Textos claros sobre o fundo escuro. */
  textPrimary: '#EAF7EC',
  textSecondary: '#A2B8A8',
  textMuted: '#6C8474',
  /** Texto sobre o verde-energia: verde-floresta escuro. */
  textOnPrimary: '#0B3B1E',
  textOnAccent: '#0B3B1E',
  /** Texto sobre fundos escuros saturados (vermelho, verde-floresta). */
  textOnDark: '#FFFFFF',

  success: '#5DF260',
  warning: '#F2B544',
  danger: '#E5574D',

  /** Percurso no mapa em verde, início verde-floresta e chegada vermelha. */
  routeLine: '#2EDB4A',
  /** Trecho em que você passa de novo por onde já correu (a volta). */
  routeRepeat: '#4FC3F7',
  routeStart: '#0B3B1E',
  routeEnd: '#E5574D',
} as const;

export type ColorName = keyof typeof colors;
