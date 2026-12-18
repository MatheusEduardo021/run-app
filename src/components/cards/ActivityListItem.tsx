import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { AppText, PressableScale, StatChip } from '@/components/ui';
import { colors, radius, shadows, spacing } from '@/theme';
import type { ActivitySummary } from '@/types/activity';
import { formatDistanceKm, formatDurationShort, formatShortDate, formatSpeedKmh, formatTime } from '@/utils/format';

type ActivityListItemProps = {
  activity: ActivitySummary;
  onPress: () => void;
};

/** Linha da lista de corridas (Home e Histórico). */
export function ActivityListItem({ activity, onPress }: ActivityListItemProps) {
  return (
    <PressableScale
      onPress={onPress}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`Corrida de ${formatDistanceKm(activity.distanceMeters)} quilômetros em ${formatShortDate(activity.startedAt)}`}
    >
      <View style={styles.iconCircle}>
        <Ionicons name="walk" size={22} color={colors.primaryDark} />
      </View>
      <View style={styles.body}>
        <AppText variant="subheading">{formatDistanceKm(activity.distanceMeters)} km</AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          {formatShortDate(activity.startedAt)} · {formatTime(activity.startedAt)}
        </AppText>
        <View style={styles.chips}>
          <StatChip icon="time-outline" label={formatDurationShort(activity.durationMs)} />
          <StatChip icon="speedometer-outline" label={`${formatSpeedKmh(activity.averageSpeedKmh)} km/h`} />
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...shadows.card,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: spacing.xxs,
  },
  chips: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
});
