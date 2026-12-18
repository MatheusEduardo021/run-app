import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { DATABASE_NAME } from '@/constants/app';
import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { useGoalReminderSync } from '@/features/goals/useGoalReminderSync';
import { ProfileProvider, useProfile } from '@/features/profile/ProfileProvider';
import { useRunSync } from '@/features/team/useRunSync';
import { useAppUpdates } from '@/hooks/useAppUpdates';
import { migrateDatabase } from '@/services/database/migrations';
import { stopLeftoverRunTracking } from '@/services/location/locationService';
import { configureNotifications } from '@/services/notifications/notificationService';
import { colors } from '@/theme';

// Avisos da meta aparecem mesmo com o app aberto.
configureNotifications();
// Importar o serviço de localização registra a tarefa do GPS da corrida; se o app
// foi fechado no meio de uma corrida, desligamos o GPS que ficou para trás.
stopLeftoverRunTracking();

/**
 * Layout raiz: a "casca" de todo o app.
 *
 * 1. <SQLiteProvider> abre o banco e roda as migrações ANTES de mostrar as telas.
 * 2. <AuthProvider> carrega a sessão da conta (login na API).
 * 3. <ProfileProvider> carrega o perfil e o disponibiliza para todas as telas.
 * 4. <RootNavigator> decide o que pode ser acessado: sem login, só a tela de login;
 *    logado sem perfil, só o onboarding; com os dois, o resto do app
 *    (o Expo Router redireciona sozinho).
 */
export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase} useSuspense={false}>
      <AuthProvider>
        <ProfileProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </ProfileProvider>
      </AuthProvider>
    </SQLiteProvider>
  );
}

function RootNavigator() {
  const { profile, isLoading } = useProfile();
  const { session, isLoading: isAuthLoading } = useAuth();
  useGoalReminderSync();
  useRunSync();
  useAppUpdates();

  if (isLoading || isAuthLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primaryDark} />
      </View>
    );
  }

  const isSignedIn = session !== null;
  const hasProfile = profile !== null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>

      <Stack.Protected guard={isSignedIn && !hasProfile}>
        <Stack.Screen name="onboarding/index" />
      </Stack.Protected>

      <Stack.Protected guard={isSignedIn && hasProfile}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="activity/prepare" options={{ presentation: 'fullScreenModal' }} />
        {/* Durante a corrida, o gesto de "voltar" fica desligado para evitar saídas acidentais. */}
        <Stack.Screen name="activity/running" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="activity/summary" options={{ gestureEnabled: false }} />
        <Stack.Screen name="history/[id]" />
        <Stack.Screen name="day/[date]" />
        <Stack.Screen name="goal" options={{ presentation: 'modal' }} />
        <Stack.Screen name="profile/edit" options={{ presentation: 'modal' }} />
        <Stack.Screen name="team/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="team/join" options={{ presentation: 'modal' }} />
        <Stack.Screen name="team/[id]" />
        <Stack.Screen name="convite/[code]" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
