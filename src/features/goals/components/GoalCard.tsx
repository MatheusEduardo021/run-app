import { StyleSheet, View } from 'react-native';

import { AppIcon, AppText, Card, PressableScale } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import { formatGoalDistance, runsLabel, type GoalProgress } from '../goalProgress';

type GoalCardProps = {
  progress: GoalProgress | null;
  onPress: () => void;
};

/**
 * Cartão da meta semanal na Início: barrinhas de progresso (uma por corrida
 * da meta), quanto falta e o bônus acumulado. Sem meta, vira um convite.
 */
export function GoalCard({ progress, onPress }: GoalCardProps) {
  if (!progress) {
    return (
      <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel="Criar meta semanal">
        <Card style={styles.inviteCard}>
          <View style={styles.iconBubble}>
            <AppIcon name="goal" size={20} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <AppText variant="subheading">Crie uma meta semanal</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Ex.: 3 corridas de 5 km. O Run! te lembra e dá bônus quando você passa da meta.
            </AppText>
          </View>
          <AppIcon name="chevronForward" size={18} color={colors.textMuted} />
        </Card>
      </PressableScale>
    );
  }

  const { goal, qualifyingRuns, remainingRuns, completed, bonusMeters, extraRuns } = progress;
  const distance = formatGoalDistance(goal.minDistanceMeters);
  const hasBonus = bonusMeters >= 10 || extraRuns > 0;

  return (
    <PressableScale onPress={onPress} pressedScale={0.98} accessibilityRole="button" accessibilityLabel="Editar meta semanal">
      <Card style={styles.card}>
        <View style={styles.header}>
          <AppIcon name={completed ? 'trophy' : 'goal'} size={18} color={colors.primary} />
          <AppText variant="subheading" style={styles.flex}>
            Meta da semana
          </AppText>
          <AppText variant="bodyStrong" color={completed ? colors.primary : colors.textSecondary}>
            {Math.min(qualifyingRuns, goal.runsPerWeek)}/{goal.runsPerWeek}
          </AppText>
        </View>

        <View style={styles.segments}>
          {Array.from({ length: goal.runsPerWeek }, (_, index) => (
            <View key={index} style={[styles.segment, index < qualifyingRuns && styles.segmentDone]} />
          ))}
        </View>

        <AppText variant="body" color={colors.textSecondary}>
          {completed
            ? `Meta batida! ${runsLabel(goal.runsPerWeek)} de pelo menos ${distance}. 🏆`
            : `Faltam ${runsLabel(remainingRuns)} de pelo menos ${distance}.`}
        </AppText>

        {hasBonus ? (
          <View style={styles.bonus}>
            <AppIcon name="bonus" size={14} color={colors.textOnPrimary} />
            <AppText variant="caption" color={colors.textOnPrimary} style={styles.bonusText}>
              {[
                bonusMeters >= 10 ? `+${formatGoalDistance(bonusMeters)} bônus` : null,
                extraRuns > 0 ? `+${runsLabel(extraRuns)} bônus` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </AppText>
          </View>
        ) : null}
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  inviteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  segments: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  segment: {
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  segmentDone: {
    backgroundColor: colors.primary,
  },
  bonus: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  bonusText: {
    fontWeight: '700',
  },
  flex: {
    flex: 1,
  },
});
