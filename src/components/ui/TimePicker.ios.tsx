import DateTimePicker from '@react-native-community/datetimepicker';
import { StyleSheet } from 'react-native';

import { colors } from '@/theme';
import type { TimePickerProps } from './TimePicker';

/**
 * Seletor de horário NATIVO do iPhone (a roleta de horas e minutos do
 * app Relógio), com tema escuro e o verde do app.
 */
export function TimePicker({ hour, minute, onChange }: TimePickerProps) {
  const value = new Date();
  value.setHours(hour, minute, 0, 0);

  return (
    <DateTimePicker
      value={value}
      mode="time"
      display="spinner"
      themeVariant="dark"
      textColor={colors.textPrimary}
      accentColor={colors.primary}
      locale="pt-BR"
      style={styles.picker}
      onChange={(_event, date) => {
        if (date) onChange(date.getHours(), date.getMinutes());
      }}
    />
  );
}

const styles = StyleSheet.create({
  picker: {
    alignSelf: 'stretch',
    height: 180,
  },
});
