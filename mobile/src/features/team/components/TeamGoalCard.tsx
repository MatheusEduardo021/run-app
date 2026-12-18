import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppIcon, AppText, Card, PressableScale } from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { TeamGoalProgress } from '@/types/team';
import { formatGoalTarget, formatTarget, periodLabel, progressRatio, remainingLabel } from '../teamFormat';
import { ProgressBar } from './ProgressBar';

/** Resumo de uma meta em grupo na aba Desafios. Toque abre os detalhes. */
export function TeamGoalCard({ progress, today }: { progress: TeamGoalProgress; today: Date }) {
  const { group } = progress;
  const names = progress.members.map((member) => (member.is_me ? 'Você' : member.display_name)).join(', ');

  return (
    <PressableScale
      onPress={() => router.push({ pathname: '/team/[id]', params: { id: String(group.id) } })}
      accessibilityRole="button"
      accessibilityLabel={`Meta ${group.name}`}
    >
      <Card style={styles.card}>
        <View style={styles.header}>
          <View style={styles.flex}>
            <AppText variant="subheading" numberOfLines={1}>
              {group.name}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
              {periodLabel(group.period)} · {names}
            </AppText>
          </View>
          <AppIcon name="chevronForward" size={16} color={colors.textMuted} />
        </View>

        <AppText variant="bodyStrong">
          {formatTarget(group.target_kind, progress.total)} de {formatGoalTarget(group)}
        </AppText>
        <ProgressBar ratio={progressRatio(progress.total, group.target_value)} />
        <AppText variant="caption" color={progress.completed ? colors.success : colors.textSecondary}>
          {remainingLabel(progress, today)}
        </AppText>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
