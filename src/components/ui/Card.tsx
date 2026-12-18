import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, shadows, spacing } from '@/theme';

type CardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Cartões "muted" ficam com fundo cinza-claro, sem sombra. */
  tone?: 'default' | 'muted' | 'primary';
};

/** Cartão branco com bordas arredondadas: o bloco visual básico do PACE. */
export function Card({ children, style, tone = 'default' }: CardProps) {
  return <View style={[styles.base, toneStyles[tone], style]}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
});

const toneStyles = StyleSheet.create({
  default: { backgroundColor: colors.surface, ...shadows.card },
  muted: { backgroundColor: colors.surfaceMuted },
  primary: { backgroundColor: colors.primary, ...shadows.floating },
});
