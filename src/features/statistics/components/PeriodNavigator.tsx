import { StyleSheet, View } from 'react-native';

import { AppText, IconButton } from '@/components/ui';
import { spacing } from '@/theme';

type PeriodNavigatorProps = {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  canGoNext: boolean;
};

/** "‹  Dezembro de 2026  ›": troca a semana/mês exibido. */
export function PeriodNavigator({ label, onPrevious, onNext, canGoNext }: PeriodNavigatorProps) {
  return (
    <View style={styles.row}>
      <IconButton icon="chevron-back" size={40} onPress={onPrevious} accessibilityLabel="Período anterior" />
      <AppText variant="subheading" align="center" style={styles.label}>
        {label}
      </AppText>
      <View style={{ opacity: canGoNext ? 1 : 0.3 }} pointerEvents={canGoNext ? 'auto' : 'none'}>
        <IconButton icon="chevron-forward" size={40} onPress={onNext} accessibilityLabel="Próximo período" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    flex: 1,
  },
});
