import { router } from 'expo-router';

import { Screen, ScreenHeader } from '@/components/ui';
import { useProfile } from '@/features/profile/ProfileProvider';
import { ProfileForm } from '@/features/profile/components/ProfileForm';
import type { ProfileInput } from '@/types/profile';

/** Edição de nickname, avatar e peso. Reaproveita o mesmo formulário do onboarding. */
export default function EditProfileScreen() {
  const { profile, updateProfile } = useProfile();

  const handleSubmit = async (input: ProfileInput) => {
    await updateProfile(input);
    router.back();
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Editar perfil" showBack />
      <ProfileForm initialProfile={profile} submitLabel="Salvar alterações" onSubmit={handleSubmit} />
    </Screen>
  );
}
