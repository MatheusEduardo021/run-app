import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import type { ActivityMetrics } from '@/types/activity';
import { formatClock, formatDistanceKm, formatEnergyKcal, formatSpeedKmh } from '@/utils/format';

type LiveMetricsPanelProps = {
  metrics: ActivityMetrics;
  currentSpeedKmh: number;
};

/** Os 5 números da corrida em andamento. A distância fica em destaque. */
export function LiveMetricsPanel({ metrics, currentSpeedKmh }: LiveMetricsPanelProps) {
  return (
    <View style={styles.container}>
      <View style={styles.hero}>
        <AppText variant="display" style={styles.distance}>
          {formatDistanceKm(metrics.distanceMeters)}
        </AppText>
        <AppText variant="label" color={colors.textSecondary}>
          Quilômetros
        </AppText>
      </View>
      <View style={styles.grid}>
        <Metric label="Tempo" value={formatClock(metrics.durationMs)} />
        <Metric label="Vel. atual" value={formatSpeedKmh(currentSpeedKmh)} unit="km/h" />
        <Metric label="Vel. média" value={formatSpeedKmh(metrics.averageSpeedKmh)} unit="km/h" />
        <Metric label="Energia (estim.)" value={`~${formatEnergyKcal(metrics.energyKcal)}`} unit="kcal" />
      </View>
    </View>
  );
}

function Metric({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={styles.metric}>
      <AppText variant="caption" color={colors.textSecondary}>
        {label}
      </AppText>
      <View style={styles.valueRow}>
        <AppText variant="metric">{value}</AppText>
        {unit ? (
          <AppText variant="caption" color={colors.textSecondary}>
            {unit}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  hero: {
    alignItems: 'center',
  },
  distance: {
    fontSize: 64,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.sm,
    columnGap: spacing.sm,
  },
  metric: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: 2,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xxs,
  },
});
