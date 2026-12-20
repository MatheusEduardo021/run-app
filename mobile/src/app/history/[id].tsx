import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';


import { Button, EmptyState, Screen, ScreenHeader } from '@/components/ui';
import { ActivityReportView } from '@/features/activity-report/components/ActivityReportView';
import { requestRunSync } from '@/features/team/runSync';
import { deleteActivity } from '@/services/database/activityRepository';
import { parseIdParam } from '@/utils/params';
import { Alert } from '@/utils/alert';

/** Detalhes de uma corrida do histórico: mesmo relatório do resumo + excluir. */
export default function ActivityDetailScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id: string }>();
  const activityId = parseIdParam(params.id);

  if (activityId === null) {
    return (
      <Screen>
        <ScreenHeader title="Corrida" showBack />
        <EmptyState icon="alert" title="Corrida não encontrada" message="Identificador inválido." />
      </Screen>
    );
  }

  const confirmDelete = () => {
    Alert.alert('Excluir esta corrida?', 'O percurso e as estatísticas desta corrida serão apagados permanentemente.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteActivity(db, activityId);
            requestRunSync();
            router.back();
          } catch (error) {
            console.error('[Run] Falha ao excluir a corrida', error);
            Alert.alert('Não foi possível excluir', 'Tente novamente.');
          }
        },
      },
    ]);
  };

  return (
    <ActivityReportView
      activityId={activityId}
      title={(activity) => (activity?.kind === 'bike' ? 'Detalhes da pedalada' : 'Detalhes da corrida')}
      showBack
      renderFooter={() => <Button label="Excluir corrida" icon="trash" variant="ghost" onPress={confirmDelete} />}
    />
  );
}
