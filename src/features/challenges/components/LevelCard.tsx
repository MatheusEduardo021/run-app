import { StyleSheet, View } from 'react-native';

import { AppIcon, AppText, Card } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import type { ChallengeState } from '../challengeRules';

/** Nível atual, pontos totais, barra até o próximo nível e sequência de semanas. */
export function LevelCard({ state }: { state: ChallengeState }) {
  const { level, totalPoints, weekStreak } = state;
  const ratio = Math.min(1, level.pointsIntoLevel / level.pointsForLevel);
  const missing = level.pointsForLevel - level.pointsIntoLevel;

  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        <View style={styles.badge}>
          <AppText variant="caption" color={colors.textOnPrimary} style={styles.bold}>
            NÍVEL
          </AppText>
          <AppText variant="title" color={colors.textOnPrimary}>
            {level.number}
          </AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="heading">{level.name}</AppText>
          <View style={styles.pointsRow}>
            <AppText variant="display">{totalPoints.toLocaleString('pt-BR')}</AppText>
            <AppText variant="body" color={colors.textSecondary}>
              pontos
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(ratio * 100)}%` }]} />
      </View>
      <AppText variant="caption" color={colors.textSecondary}>
        Faltam {missing.toLocaleString('pt-BR')} pontos para o nível {level.number + 1}.
      </AppText>

      <View style={styles.streak}>
        <AppIcon name="energy" size={16} color={weekStreak > 0 ? colors.primary : colors.textMuted} />
        <AppText variant="bodyStrong" color={weekStreak > 0 ? colors.primary : colors.textSecondary}>
          {weekStreak === 0
            ? 'Corra esta semana para começar uma sequência'
            : weekStreak === 1
              ? '1 semana seguida correndo'
              : `${weekStreak} semanas seguidas correndo`}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  badge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  bold: {
    fontWeight: '800',
    letterSpacing: 1,
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  track: {
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  flex: {
    flex: 1,
  },
});
