import type { TextStyle } from 'react-native';

/**
 * Estilos de texto do PACE.
 *
 * Usamos a fonte do sistema (SF Pro no iPhone): é limpa, legível
 * e não exige baixar arquivos de fonte.
 * `fontVariant: ['tabular-nums']` faz todos os números terem a mesma largura,
 * evitando que o cronômetro "tremule" enquanto os dígitos mudam.
 */
export const typography = {
  display: { fontSize: 44, fontWeight: '700', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  heading: { fontSize: 20, fontWeight: '600' },
  subheading: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400' },
  bodyStrong: { fontSize: 15, fontWeight: '600' },
  caption: { fontSize: 13, fontWeight: '400' },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' },
  metric: { fontSize: 24, fontWeight: '700', fontVariant: ['tabular-nums'] },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
