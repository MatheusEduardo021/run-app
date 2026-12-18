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
};

/** Cabeçalho centralizado com botão de voltar opcional, como na referência. */
export function ScreenHeader({ title, showBack = false, right }: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.side}>
        {showBack ? <IconButton icon="chevron-back" accessibilityLabel="Voltar" onPress={() => router.back()} /> : null}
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
