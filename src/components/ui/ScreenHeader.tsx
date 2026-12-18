import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

type ScreenHeaderProps = {
  title: string;
  showBack?: boolean;
  right?: ReactNode;
  /**
   * Título grande alinhado à esquerda ("Large Title" do iOS), usado nas telas
   * principais das abas, como nos apps da Apple. Telas internas usam o
   * título centralizado com botão de voltar.
   */
  large?: boolean;
};

/** Cabeçalho centralizado com botão de voltar opcional, como na referência. */
export function ScreenHeader({ title, showBack = false, right, large = false }: ScreenHeaderProps) {
  if (large) {
    return (
      <View style={[styles.row, styles.largeRow]}>
        <AppText variant="largeTitle" style={styles.title} numberOfLines={1} accessibilityRole="header">
          {title}
        </AppText>
        {right}
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {showBack ? <IconButton icon="chevronBack" accessibilityLabel="Voltar" onPress={() => router.back()} /> : null}
      </View>
      <AppText variant="heading" align="center" style={styles.title} numberOfLines={1}>
        {title}
      </AppText>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    marginTop: spacing.xs,
  },
  largeRow: {
    marginTop: spacing.sm,
  },
  side: {
    width: 52,
  },
  right: {
    alignItems: 'flex-end',
  },
  title: {
    flex: 1,
  },
});
