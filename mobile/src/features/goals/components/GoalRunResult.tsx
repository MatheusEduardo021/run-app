import { StyleSheet, View } from 'react-native';

import { AppIcon, AppText, Card } from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { ActivityKind } from '@/types/activity';
import {
  countsForGoal,
  formatGoalDistance,
  isQualifyingRun,
  runBonusMeters,
  runsLabel,
  type GoalProgress,
} from '../goalProgress';

type GoalRunResultProps = {
  run: { distanceMeters: number; kind: ActivityKind };
  progress: GoalProgress;
};

/** No resumo da corrida: se ela valeu para a meta, o bônus e como ficou a semana. */
export function GoalRunResult({ run, progress }: GoalRunResultProps) {
  const { goal } = progress;
  const qualifies = isQualifyingRun(run, goal);
  const bonus = runBonusMeters(run, goal);
  const missing = goal.minDistanceMeters - run.distanceMeters;

  return (
    <Card style={[styles.card, qualifies && styles.cardSuccess]}>
      <View style={styles.row}>
        <AppIcon name={progress.completed && qualifies ? 'trophy' : 'goal'} size={20} color={qualifies ? colors.textOnPrimary : colors.primary} />
        <AppText variant="subheading" color={qualifies ? colors.textOnPrimary : colors.textPrimary} style={styles.flex}>
          {qualifies ? 'Valeu para a meta!' : 'Não valeu para a meta'}
        </AppText>
        {qualifies && bonus >= 10 ? (
          <View style={styles.bonus}>
            <AppIcon name="bonus" size={12} color={colors.primary} />
            <AppText variant="caption" color={colors.primary} style={styles.bold}>
              +{formatGoalDistance(bonus)} bônus
            </AppText>
          </View>
        ) : null}
      </View>
      <AppText variant="body" color={qualifies ? colors.textOnPrimary : colors.textSecondary}>
        {qualifies
          ? progress.completed
            ? `Meta da semana batida: ${Math.min(progress.qualifyingRuns, goal.runsPerWeek)}/${goal.runsPerWeek}. 🏆`
            : `${progress.qualifyingRuns}/${goal.runsPerWeek} nesta semana. Faltam ${runsLabel(progress.remainingRuns)}.`
          : !countsForGoal(run, goal)
            ? 'Sua meta semanal conta só corridas. Para valer pedaladas, ligue "Pedaladas contam" na meta.'
            : `Faltaram ${formatGoalDistance(missing)} para chegar a ${formatGoalDistance(goal.minDistanceMeters)}.`}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
  },
  cardSuccess: {
    backgroundColor: colors.primary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  bonus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: colors.brandDeep,
  },
  bold: {
    fontWeight: '700',
  },
  flex: {
    flex: 1,
  },
});
