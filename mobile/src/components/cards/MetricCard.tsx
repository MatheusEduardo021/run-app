import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppIcon, AppText, Card, type IconName } from '@/components/ui';
import { colors, spacing } from '@/theme';

type MetricCardProps = {
  icon: IconName;
  label: string;
  value: string;
  unit?: string;
  /** Texto pequeno abaixo do valor, ex.: "estimativa". */
  hint?: string;
  style?: StyleProp<ViewStyle>;
};

/** Cartão com um número em destaque: distância, tempo, velocidade... */
export function MetricCard({ icon, label, value, unit, hint, style }: MetricCardProps) {
  return (
    <Card style={[styles.card, style]}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <AppIcon name={icon} size={15} color={colors.primaryDark} />
        </View>
        <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={styles.label}>
          {label}
        </AppText>
      </View>
      <View style={styles.valueRow}>
        <AppText variant="metric" numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </AppText>
        {unit ? (
          <AppText variant="caption" color={colors.textSecondary}>
            {unit}
          </AppText>
        ) : null}
      </View>
      {hint ? (
        <AppText variant="caption" color={colors.textMuted}>
          {hint}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    gap: spacing.xs,
    padding: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xxs,
  },
});
