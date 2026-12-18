import { StyleSheet, View } from 'react-native';

import { AppIcon, AppText, Card } from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { Achievement } from '../challengeRules';

/** Medalha de conquista: verde quando desbloqueada, apagada com cadeado quando não. */
export function AchievementTile({ achievement }: { achievement: Achievement }) {
  const { unlocked } = achievement;

  return (
    <Card style={[styles.card, !unlocked && styles.locked]}>
      <View style={[styles.medal, unlocked && styles.medalUnlocked]}>
        <AppIcon
          name={unlocked ? achievement.icon : 'lock'}
          size={22}
          color={unlocked ? colors.textOnPrimary : colors.textMuted}
        />
      </View>
      <AppText variant="bodyStrong" align="center" numberOfLines={1}>
        {achievement.title}
      </AppText>
      <AppText variant="caption" color={colors.textSecondary} align="center" numberOfLines={2}>
        {achievement.description}
      </AppText>
      <AppText variant="caption" color={unlocked ? colors.primary : colors.textMuted} style={styles.bold}>
        {unlocked ? `+${achievement.points} pontos` : `${achievement.points} pontos`}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.md,
  },
  locked: {
    opacity: 0.6,
  },
  medal: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  medalUnlocked: {
    backgroundColor: colors.primary,
  },
  bold: {
    fontWeight: '700',
  },
});
