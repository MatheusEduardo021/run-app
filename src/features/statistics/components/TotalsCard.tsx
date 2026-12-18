import { StyleSheet, View } from 'react-native';

import { AppText, Card, StatChip } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { formatDistanceKm, formatDurationShort, formatEnergyKcal } from '@/utils/format';
import type { Totals } from '../aggregate';

type TotalsCardProps = {
  title: string;
  totals: Totals;
};

/** Cartão com a distância do período em destaque e tempo/energia/corridas em pílulas. */
export function TotalsCard({ title, totals }: TotalsCardProps) {
  const activityLabel = totals.activityCount === 1 ? '1 corrida' : `${totals.activityCount} corridas`;

  return (
    <Card style={styles.card}>
      <AppText variant="subheading">{title}</AppText>
      <View style={styles.distanceRow}>
        <AppText variant="display">{formatDistanceKm(totals.distanceMeters)}</AppText>
        <AppText variant="body" color={colors.textSecondary}>
          km
        </AppText>
      </View>
      <View style={styles.chips}>
        <StatChip icon="time-outline" label={formatDurationShort(totals.durationMs)} tone="primary" />
        <StatChip icon="flame-outline" label={`~${formatEnergyKcal(totals.energyKcal)} kcal`} tone="primary" />
        <StatChip icon="walk-outline" label={activityLabel} />
      </View>
      <AppText variant="caption" color={colors.textMuted}>
        Energia é uma estimativa aproximada, não uma medição.
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});
