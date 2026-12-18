import { StyleSheet, View } from 'react-native';

import { RouteMap } from '@/components/maps/RouteMap';
import { AppIcon, AppText, Card, PressableScale, StatChip } from '@/components/ui';
import { NoRouteMap } from '@/features/activity-report/components/NoRouteMap';
import { colors, radius, spacing } from '@/theme';
import type { ActivityDetail } from '@/types/activity';
import { formatDistanceKm, formatDurationShort, formatEnergyKcal, formatSpeedKmh, formatTime } from '@/utils/format';

type DayRunCardProps = {
  activity: ActivityDetail;
  onPress: () => void;
};

/** Uma corrida do dia: mapa do trajeto real, horário e números principais. */
export function DayRunCard({ activity, onPress }: DayRunCardProps) {
  return (
    <PressableScale onPress={onPress} pressedScale={0.98} accessibilityRole="button" accessibilityLabel="Abrir detalhes da corrida">
      <Card style={styles.card}>
        {activity.points.length >= 2 ? (
          <RouteMap points={activity.points} style={styles.map} edgePadding={28} />
        ) : (
          <NoRouteMap style={styles.map} />
        )}
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <View style={styles.title}>
              <AppText variant="caption" color={colors.textSecondary}>
                Início às {formatTime(activity.startedAt)}
              </AppText>
              <View style={styles.distanceRow}>
                <AppText variant="metric">{formatDistanceKm(activity.distanceMeters)}</AppText>
                <AppText variant="body" color={colors.textSecondary}>
                  km
                </AppText>
              </View>
            </View>
            <AppIcon name="chevronForward" size={18} color={colors.textMuted} />
          </View>
          <View style={styles.chips}>
            <StatChip icon="time" label={formatDurationShort(activity.durationMs)} tone="primary" />
            <StatChip icon="speed" label={`${formatSpeedKmh(activity.averageSpeedKmh)} km/h`} />
            <StatChip icon="energy" label={`~${formatEnergyKcal(activity.energyKcal)} kcal`} />
          </View>
        </View>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  map: {
    height: 170,
    borderRadius: 0,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  body: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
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
