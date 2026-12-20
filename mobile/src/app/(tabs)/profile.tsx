import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { MetricCard } from '@/components/cards/MetricCard';
import { AppIcon, AppText, Avatar, Button, Card, Screen, ScreenHeader, type IconName } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProfile } from '@/features/profile/ProfileProvider';
import { requestRunSync } from '@/features/team/runSync';
import { useFocusedQuery } from '@/hooks/useFocusedQuery';
import { deleteAllActivities, getLifetimeTotals } from '@/services/database/activityRepository';
import { colors, spacing } from '@/theme';
import { formatDistanceKm, formatDurationShort } from '@/utils/format';
import { Alert } from '@/utils/alert';

/** Perfil: dados do usuário, totais acumulados, privacidade e apagar histórico. */
export default function ProfileScreen() {
  const db = useSQLiteContext();
  const { profile } = useProfile();
  const { session, signOut } = useAuth();
  const loadTotals = useCallback(() => getLifetimeTotals(db), [db]);
  const { data: totals, reload } = useFocusedQuery(loadTotals);

  const confirmDeleteHistory = () => {
    Alert.alert(
      'Apagar todo o histórico?',
      'Todas as corridas, percursos e estatísticas serão apagados deste aparelho. Essa ação NÃO pode ser desfeita. Seu perfil será mantido.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar tudo',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAllActivities(db);
              requestRunSync();
              await reload();
              Alert.alert('Histórico apagado', 'Todas as corridas foram removidas.');
            } catch (error) {
              console.error('[Run] Falha ao apagar o histórico', error);
              Alert.alert('Não foi possível apagar', 'Tente novamente.');
            }
          },
        },
      ],
    );
  };

  const confirmSignOut = () => {
    Alert.alert('Sair da conta?', 'Suas corridas e seu perfil continuam salvos neste aparelho.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  const account = session?.user;

  return (
    <Screen>
      <ScreenHeader title="Perfil" large />

      <Card style={styles.identity}>
        <Avatar uri={profile?.avatarUri ?? null} name={profile?.nickname ?? ''} size={96} />
        <AppText variant="title">{profile?.nickname}</AppText>
        {profile?.weightKg ? (
          <AppText variant="caption" color={colors.textSecondary}>
            Peso para estimativas: {profile.weightKg} kg
          </AppText>
        ) : null}
        <Button label="Editar perfil" icon="edit" variant="secondary" onPress={() => router.push('/profile/edit')} />
      </Card>

      <View style={styles.row}>
        <MetricCard icon="run" label="Atividades" value={String(totals?.activityCount ?? 0)} />
        <MetricCard icon="distance" label="Distância total" value={formatDistanceKm(totals?.distanceMeters ?? 0)} unit="km" />
      </View>
      <MetricCard icon="time" label="Tempo total em atividade" value={formatDurationShort(totals?.durationMs ?? 0)} />

      <Button label="Meta semanal e lembretes" icon="goal" variant="secondary" onPress={() => router.push('/goal')} />

      <Card style={styles.section}>
        <AppText variant="subheading">Conta</AppText>
        <PrivacyItem
          icon="account"
          text={account?.email ?? account?.name ?? 'Conectado com a Apple (e-mail não compartilhado).'}
        />
        <Button label="Sair da conta" icon="logout" variant="ghost" onPress={confirmSignOut} />
      </Card>

      <Card style={styles.section}>
        <AppText variant="subheading">Privacidade</AppText>
        <PrivacyItem
          icon="iphone"
          text="Suas corridas ficam neste aparelho. Nas metas em grupo, só o resumo (data, distância e tempo) é compartilhado com o grupo."
        />
        <PrivacyItem icon="location" text="A localização só é usada durante uma corrida iniciada por você (mesmo com a tela travada)." />
        <PrivacyItem icon="offline" text="Nenhuma coordenada é enviada para servidores externos." />
        <Button
          label="Permissões nos Ajustes do aparelho"
          icon="settings"
          variant="ghost"
          onPress={() => void Linking.openSettings()}
        />
      </Card>

      <Card style={styles.section}>
        <AppText variant="subheading">Dados</AppText>
        <AppText variant="body" color={colors.textSecondary}>
          Apague todas as corridas registradas. Seu perfil continua salvo.
        </AppText>
        <Button label="Apagar histórico" icon="trash" variant="danger" onPress={confirmDeleteHistory} />
      </Card>

      <AppText variant="caption" color={colors.textSecondary} align="center">
        {appVersionLabel()}
      </AppText>
    </Screen>
  );
}

function PrivacyItem({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.privacyItem}>
      <AppIcon name={icon} size={18} color={colors.primaryDark} />
      <AppText variant="body" color={colors.textSecondary} style={styles.privacyText}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  identity: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  section: {
    gap: spacing.sm,
  },
  privacyItem: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  privacyText: {
    flex: 1,
  },
});

/** Ex.: "Run! 1.1.0 · atualização de 18/12, 21:05" (ou "versão instalada" sem atualização pelo ar). */
function appVersionLabel() {
  const version = Updates.runtimeVersion ?? 'dev';
  if (Updates.isEmbeddedLaunch || !Updates.createdAt) return `Run! ${version} · versão instalada`;
  const when = Updates.createdAt.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  return `Run! ${version} · atualização de ${when}`;
}
