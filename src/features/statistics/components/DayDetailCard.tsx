import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, Card, StatChip } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { formatDistanceKm, formatDurationShort, formatEnergyKcal, formatLongDate } from '@/utils/format';
import type { DailyTotals } from '../aggregate';

/** Resumo do dia tocado no calendário/gráfico. */
export function DayDetailCard({ day }: { day: DailyTotals }) {
  const hasActivity = day.activityCount > 0;

  return (
    <Card style={styles.card}>
      <AppText variant="subheading">{formatLongDate(day.dayStart)}</AppText>
      {hasActivity ? (
        <View style={styles.chips}>
          <StatChip icon="distance" label={`${formatDistanceKm(day.distanceMeters)} km`} tone="primary" />
          <StatChip icon="time" label={formatDurationShort(day.durationMs)} />
          <StatChip icon="energy" label={`~${formatEnergyKcal(day.energyKcal)} kcal`} />
          <StatChip icon="run" label={day.activityCount === 1 ? '1 corrida' : `${day.activityCount} corridas`} />
        </View>
      ) : null}
      {hasActivity ? (
        <Button
          label="Ver corridas e trajetos"
          icon="map"
          variant="secondary"
          onPress={() => router.push({ pathname: '/day/[date]', params: { date: day.key } })}
        />
      ) : (
        <AppText variant="body" color={colors.textSecondary}>
          Nenhuma corrida neste dia.
        </AppText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});
