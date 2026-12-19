import { router, useLocalSearchParams } from 'expo-router';

import { Button, EmptyState, Screen } from '@/components/ui';
import { ActivityReportView } from '@/features/activity-report/components/ActivityReportView';
import { RunPointsBanner } from '@/features/challenges/components/RunPointsBanner';
import { GoalRunResult } from '@/features/goals/components/GoalRunResult';
import { useWeeklyGoal } from '@/features/goals/useWeeklyGoal';
import { useToday } from '@/hooks/useToday';
import { parseIdParam } from '@/utils/params';

/** Resumo exibido logo após FINALIZAR. CONCLUÍDO volta para a Home. */
export default function ActivitySummaryScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const activityId = parseIdParam(params.id);
  const goHome = () => router.dismissTo('/');
  const now = useToday();
  const goal = useWeeklyGoal(now);

  if (activityId === null) {
    return (
      <Screen>
        <EmptyState icon="alert" title="Resumo indisponível" message="Identificador de corrida inválido." />
        <Button label="CONCLUÍDO" onPress={goHome} />
      </Screen>
    );
  }

  return (
    <ActivityReportView
      activityId={activityId}
      title={(activity) => (activity?.kind === 'bike' ? 'Pedalada concluída!' : 'Corrida concluída!')}
      showBack={false}
      renderExtra={(activity) => (
        <>
          {activity.kind === 'run' ? <RunPointsBanner run={activity} /> : null}
          {goal.data ? <GoalRunResult run={activity} progress={goal.data} /> : null}
        </>
      )}
      renderFooter={() => <Button label="CONCLUÍDO" icon="checkmark" onPress={goHome} />}
    />
  );
}
