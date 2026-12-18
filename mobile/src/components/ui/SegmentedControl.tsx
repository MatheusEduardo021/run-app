import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { AppText } from './AppText';

type Option<T extends string> = { value: T; label: string };

export type SegmentedControlProps<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/**
 * Seletor de opções em formato de pílulas (ex.: Semana | Mês).
 * O `<T extends string>` é um "genérico" do TypeScript: o componente
 * aceita qualquer conjunto de textos e garante que onChange receba um deles.
 */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.option, isActive && styles.optionActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <AppText variant="bodyStrong" color={isActive ? colors.textOnPrimary : colors.textSecondary}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: spacing.xxs,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm - 2,
    borderRadius: radius.pill,
  },
  optionActive: {
    backgroundColor: colors.primary,
  },
});
