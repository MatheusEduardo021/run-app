import { router } from 'expo-router';
import { useState } from 'react';


import { Screen, ScreenHeader } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProfile } from '@/features/profile/ProfileProvider';
import { TeamGoalForm, type TeamGoalFormValues } from '@/features/team/components/TeamGoalForm';
import { createTeamGoal } from '@/services/api/teamApi';
import { Alert } from '@/utils/alert';

/** Criar uma meta em grupo. Ao criar, abre os detalhes, onde está o botão de convidar. */
export default function NewTeamGoalScreen() {
  const { session } = useAuth();
  const { profile } = useProfile();
  const [isSaving, setIsSaving] = useState(false);

  const create = async (values: TeamGoalFormValues) => {
    if (!session) return;
    setIsSaving(true);
    try {
      const goal = await createTeamGoal(session.token, {
        name: values.name,
        period: values.period,
        target_kind: values.targetKind,
        target_value: values.targetKind === 'distance' ? values.targetAmount * 1000 : values.targetAmount,
        display_name: profile?.nickname ?? 'Corredor',
        includes_bike: values.includesBike,
      });
      router.replace({ pathname: '/team/[id]', params: { id: String(goal.id), created: '1' } });
    } catch (error) {
      Alert.alert('Não foi possível criar a meta', error instanceof Error ? error.message : 'Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title="Nova meta em grupo" showBack />
      <TeamGoalForm isSaving={isSaving} onSubmit={(values) => void create(values)} />
    </Screen>
  );
}
