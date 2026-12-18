import { StyleSheet, View } from 'react-native';

import { AppIcon, AppText } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import type { Mission } from '../challengeRules';

/** Uma missão da semana: ícone, título, barra de progresso e pontos. */
export function MissionRow({ mission }: { mission: Mission }) {
  const ratio = Math.min(1, mission.current / mission.target);

  return (
    <View style={styles.row}>
      <View style={[styles.icon, mission.done && styles.iconDone]}>
        <AppIcon
          name={mission.done ? 'checkmark' : mission.icon}
          size={18}
          color={mission.done ? colors.textOnPrimary : colors.primary}
        />
      </View>
      <View style={styles.body}>
        <AppText variant="bodyStrong" color={mission.done ? colors.textSecondary : colors.textPrimary}>
          {mission.title}
        </AppText>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(ratio * 100)}%` }]} />
        </View>
        <AppText variant="caption" color={colors.textMuted}>
          {mission.progressLabel}
        </AppText>
      </View>
      <View style={[styles.points, mission.done && styles.pointsDone]}>
        <AppText variant="caption" color={mission.done ? colors.textOnPrimary : colors.primary} style={styles.bold}>
          +{mission.points}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  iconDone: {
    backgroundColor: colors.primary,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  points: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  pointsDone: {
    backgroundColor: colors.primary,
  },
  bold: {
    fontWeight: '700',
  },
});
