import { StyleSheet, View } from 'react-native';

import { AppText, BrandLogo, Screen } from '@/components/ui';
import { useProfile } from '@/features/profile/ProfileProvider';
import { ProfileForm } from '@/features/profile/components/ProfileForm';
import { colors, spacing } from '@/theme';

/**
 * Tela de boas-vindas (primeiro acesso).
 * Ao salvar o perfil, o layout raiz detecta que agora existe um perfil
 * e leva o usuário automaticamente para a Home.
 */
export default function OnboardingScreen() {
  const { updateProfile } = useProfile();

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.hero}>
        <BrandLogo height={56} style={styles.logo} />
        <AppText variant="title" align="center">
          Bem-vindo!
        </AppText>
        <AppText variant="body" color={colors.textSecondary} align="center">
          Registre suas corridas com o GPS do iPhone e acompanhe sua evolução. Sem cadastro, sem e-mail: tudo fica
          salvo apenas neste aparelho.
        </AppText>
      </View>
      <ProfileForm submitLabel="Criar perfil" onSubmit={updateProfile} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.xxl,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  logo: {
    marginBottom: spacing.md,
  },
});
