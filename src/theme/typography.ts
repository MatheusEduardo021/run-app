import type { TextStyle } from 'react-native';

/**
 * Estilos de texto do Run!.
 *
 * Usamos a fonte do sistema (SF Pro no iPhone): é limpa, legível
 * e não exige baixar arquivos de fonte.
 * `fontVariant: ['tabular-nums']` faz todos os números terem a mesma largura,
 * evitando que o cronômetro "tremule" enquanto os dígitos mudam.
 *
 * Identidade: números grandes em itálico extra-negrito, ecoando o "Run!"
 * inclinado do logo (sensação de movimento). Textos comuns ficam retos.
 */
export const typography = {
  display: { fontSize: 44, fontWeight: '800', fontStyle: 'italic', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  /** "Large Title" das Human Interface Guidelines: 34 pt, negrito. */
  largeTitle: { fontSize: 34, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  heading: { fontSize: 20, fontWeight: '600' },
  subheading: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400' },
  bodyStrong: { fontSize: 15, fontWeight: '600' },
  caption: { fontSize: 13, fontWeight: '400' },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' },
  metric: { fontSize: 24, fontWeight: '800', fontStyle: 'italic', fontVariant: ['tabular-nums'] },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
