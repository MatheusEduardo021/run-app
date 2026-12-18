import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { selectionFeedback } from '@/utils/haptics';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

type StepperProps = {
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Como mostrar o valor (ex.: 5 → "5 km"). */
  format: (value: number) => string;
  onChange: (value: number) => void;
  accessibilityLabel: string;
};

/**
 * Seletor "– valor +", como o UIStepper do iOS, para números pequenos
 * (corridas por semana, km por corrida). Evita digitar no teclado.
 */
export function Stepper({ value, min, max, step = 1, format, onChange, accessibilityLabel }: StepperProps) {
  const change = (delta: number) => {
    const next = Math.min(max, Math.max(min, Math.round((value + delta) * 10) / 10));
    if (next === value) return;
    selectionFeedback();
    onChange(next);
  };

  return (
    <View style={styles.row} accessibilityLabel={accessibilityLabel}>
      <IconButton icon="minus" size={40} onPress={() => change(-step)} disabled={value <= min} accessibilityLabel="Diminuir" />
      <AppText variant="metric" style={styles.value}>
        {format(value)}
      </AppText>
      <IconButton icon="plus" size={40} onPress={() => change(step)} disabled={value >= max} accessibilityLabel="Aumentar" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  value: {
    flex: 1,
    textAlign: 'center',
  },
});
