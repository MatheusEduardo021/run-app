import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { Stepper } from './Stepper';

export type TimePickerProps = {
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
};

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Seletor de horário para web/Android: hora e minuto com "– valor +".
 * No iPhone é usado `TimePicker.ios.tsx`, com a roleta nativa da Apple.
 */
export function TimePicker({ hour, minute, onChange }: TimePickerProps) {
  return (
    <View style={styles.container}>
      <Stepper value={hour} min={0} max={23} format={(value) => `${pad(value)} h`} onChange={(value) => onChange(value, minute)} accessibilityLabel="Hora" />
      <Stepper
        value={minute}
        min={0}
        max={55}
        step={5}
        format={(value) => `${pad(value)} min`}
        onChange={(value) => onChange(hour, value)}
        accessibilityLabel="Minuto"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
});
