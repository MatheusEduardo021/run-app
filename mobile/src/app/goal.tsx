import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { Screen, ScreenHeader } from '@/components/ui';
import { GoalForm } from '@/features/goals/components/GoalForm';
import { syncGoalReminders } from '@/features/goals/goalNotifications';
import { useFocusedQuery } from '@/hooks/useFocusedQuery';
import { deleteWeeklyGoal, getWeeklyGoal, saveWeeklyGoal } from '@/services/database/goalRepository';
import { requestNotificationPermission } from '@/services/notifications/notificationService';
import { colors } from '@/theme';
import type { WeeklyGoal } from '@/types/goal';
import { Alert } from '@/utils/alert';

/** Criar, editar ou remover a meta semanal (opcional). */
export default function GoalScreen() {
  const db = useSQLiteContext();
  const loader = useCallback(() => getWeeklyGoal(db), [db]);
  const { data: goal, isLoading } = useFocusedQuery(loader);
  const [isSaving, setIsSaving] = useState(false);

  const save = async (next: WeeklyGoal) => {
    setIsSaving(true);
    try {
      await saveWeeklyGoal(db, next);
      const allowed = next.remindersEnabled ? await requestNotificationPermission() : true;
      await syncGoalReminders(db);
      if (!allowed) {
        Alert.alert(
          'Meta salva, mas sem avisos',
          'As notificações do Run! estão desativadas. Para receber os lembretes, ative em Ajustes > Notificações.',
        );
      }
      router.back();
    } catch (error) {
      console.error('[Run] Falha ao salvar a meta', error);
      Alert.alert('Não foi possível salvar', 'Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmRemove = () =>
    Alert.alert('Remover a meta?', 'Os lembretes também serão cancelados. Suas corridas não são apagadas.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          await deleteWeeklyGoal(db);
          await syncGoalReminders(db);
          router.back();
        },
      },
    ]);

  return (
    <Screen>
      <ScreenHeader title="Meta semanal" showBack />
      {isLoading && goal === undefined ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <GoalForm
          initialGoal={goal ?? null}
          isSaving={isSaving}
          onSave={(next) => void save(next)}
          onRemove={goal ? confirmRemove : undefined}
        />
      )}
    </Screen>
  );
}
