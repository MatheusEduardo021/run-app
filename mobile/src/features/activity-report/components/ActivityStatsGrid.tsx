import { StyleSheet, View } from 'react-native';

import { MetricCard } from '@/components/cards/MetricCard';
import { spacing } from '@/theme';
import type { ActivitySummary } from '@/types/activity';
import { formatClock, formatDistanceKm, formatEnergyKcal, formatSpeedKmh, formatTime } from '@/utils/format';

/** Grade com todas as estatísticas da corrida (abaixo do cartão). */
export function ActivityStatsGrid({ activity }: { activity: ActivitySummary }) {
  return (
    <View style={styles.grid}>
      <View style={styles.row}>
        <MetricCard icon="distance" label="Distância" value={formatDistanceKm(activity.distanceMeters)} unit="km" />
        <MetricCard icon="time" label="Tempo ativo" value={formatClock(activity.durationMs)} />
      </View>
      <View style={styles.row}>
        <MetricCard
          icon="speed"
          label="Vel. média"
          value={formatSpeedKmh(activity.averageSpeedKmh)}
          unit="km/h"
        />
        <MetricCard
          icon="maxSpeed"
          label="Vel. máxima"
          value={activity.maxSpeedKmh !== null ? formatSpeedKmh(activity.maxSpeedKmh) : '—'}
          unit={activity.maxSpeedKmh !== null ? 'km/h' : undefined}
          hint={activity.maxSpeedKmh === null ? 'Sem dados confiáveis' : undefined}
        />
      </View>
      <View style={styles.row}>
        <MetricCard
          icon="energy"
          label="Energia"
          value={formatEnergyKcal(activity.energyKcal)}
          unit="kcal"
          hint="Estimativa aproximada"
        />
        <MetricCard
          icon="calendar"
          label="Horário"
          value={`${formatTime(activity.startedAt)}`}
          hint={`até ${formatTime(activity.endedAt)}`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
