import { StyleSheet, View } from 'react-native';

import { AppText, Card, StatChip } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { formatDistanceKm, formatDurationShort, formatEnergyKcal, formatPace } from '@/utils/format';
import type { Totals } from '../aggregate';

type TotalsCardProps = {
  title: string;
  totals: Totals;
  /** Frase mostrada quando ainda não há corridas no período. */
  emptyMessage?: string;
};

/**
 * Cartão com a distância do período em destaque e, em pílulas:
 * tempo, ritmo médio (min/km) e calorias.
 */
export function TotalsCard({ title, totals, emptyMessage = 'Nenhuma corrida neste período.' }: TotalsCardProps) {
  const hasActivity = totals.activityCount > 0;
  const calories = formatEnergyKcal(totals.energyKcal);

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
        <StatChip icon="time" label={formatDurationShort(totals.durationMs)} tone="primary" />
        <StatChip icon="run" label={`${formatPace(totals.distanceMeters, totals.durationMs)} /km`} tone="primary" />
        <StatChip icon="energy" label={`${hasActivity ? '~' : ''}${calories} calorias`} />
      </View>
      <AppText variant="caption" color={colors.textMuted}>
        {hasActivity ? 'Calorias são uma estimativa aproximada, não uma medição.' : emptyMessage}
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
