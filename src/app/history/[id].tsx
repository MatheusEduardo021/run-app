import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Alert } from 'react-native';

import { Button, EmptyState, Screen, ScreenHeader } from '@/components/ui';
import { ActivityReportView } from '@/features/activity-report/components/ActivityReportView';
import { deleteActivity } from '@/services/database/activityRepository';
import { parseIdParam } from '@/utils/params';

/** Detalhes de uma corrida do histórico: mesmo relatório do resumo + excluir. */
export default function ActivityDetailScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id: string }>();
  const activityId = parseIdParam(params.id);

  if (activityId === null) {
    return (
      <Screen>
        <ScreenHeader title="Corrida" showBack />
        <EmptyState icon="alert-circle-outline" title="Corrida não encontrada" message="Identificador inválido." />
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
            router.back();
          } catch (error) {
            console.error('[PACE] Falha ao excluir a corrida', error);
            Alert.alert('Não foi possível excluir', 'Tente novamente.');
          }
        },
      },
    ]);
  };

  return (
    <ActivityReportView
      activityId={activityId}
      title="Detalhes da corrida"
      showBack
      renderFooter={() => <Button label="Excluir corrida" icon="trash-outline" variant="ghost" onPress={confirmDelete} />}
    />
  );
}
