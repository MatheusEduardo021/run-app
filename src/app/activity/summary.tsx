import { router, useLocalSearchParams } from 'expo-router';

import { Button, EmptyState, Screen } from '@/components/ui';
import { ActivityReportView } from '@/features/activity-report/components/ActivityReportView';
import { parseIdParam } from '@/utils/params';

/** Resumo exibido logo após FINALIZAR. CONCLUÍDO volta para a Home. */
export default function ActivitySummaryScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const activityId = parseIdParam(params.id);
  const goHome = () => router.dismissTo('/');

  if (activityId === null) {
    return (
      <Screen>
        <EmptyState icon="alert-circle-outline" title="Resumo indisponível" message="Identificador de corrida inválido." />
        <Button label="CONCLUÍDO" onPress={goHome} />
      </Screen>
    );
  }

  return (
    <ActivityReportView
      activityId={activityId}
      title="Corrida concluída!"
      showBack={false}
      renderFooter={() => <Button label="CONCLUÍDO" icon="checkmark" onPress={goHome} />}
    />
  );
}
