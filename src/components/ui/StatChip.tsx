import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { AppText } from './AppText';

type StatChipProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  tone?: 'primary' | 'soft';
};

/** Pequena "pílula" com ícone e valor, como "64 min" ou "4,2 km". */
export function StatChip({ icon, label, tone = 'soft' }: StatChipProps) {
  const isPrimary = tone === 'primary';
  const foreground = isPrimary ? colors.textOnPrimary : colors.primary;

  return (
    <View style={[styles.base, { backgroundColor: isPrimary ? colors.primaryDark : colors.primarySoft }]}>
      <Ionicons name={icon} size={13} color={foreground} />
      <AppText variant="caption" color={foreground} style={styles.label}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.sm - 2,
    paddingVertical: spacing.xxs + 2,
    borderRadius: radius.pill,
  },
  label: {
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
