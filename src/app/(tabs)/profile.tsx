import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, type ComponentProps } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';

import { MetricCard } from '@/components/cards/MetricCard';
import { AppText, Avatar, Button, Card, Screen, ScreenHeader } from '@/components/ui';
import { useProfile } from '@/features/profile/ProfileProvider';
import { useFocusedQuery } from '@/hooks/useFocusedQuery';
import { deleteAllActivities, getLifetimeTotals } from '@/services/database/activityRepository';
import { colors, spacing } from '@/theme';
import { formatDistanceKm, formatDurationShort } from '@/utils/format';

/** Perfil: dados do usuário, totais acumulados, privacidade e apagar histórico. */
export default function ProfileScreen() {
  const db = useSQLiteContext();
  const { profile } = useProfile();
  const loadTotals = useCallback(() => getLifetimeTotals(db), [db]);
  const { data: totals, reload } = useFocusedQuery(loadTotals);

  const confirmDeleteHistory = () => {
    Alert.alert(
      'Apagar todo o histórico?',
      'Todas as corridas, percursos e estatísticas serão apagados deste iPhone. Essa ação NÃO pode ser desfeita. Seu perfil será mantido.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar tudo',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAllActivities(db);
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

  return (
    <Screen>
      <ScreenHeader title="Perfil" />

      <Card style={styles.identity}>
        <Avatar uri={profile?.avatarUri ?? null} name={profile?.nickname ?? ''} size={96} />
        <AppText variant="title">{profile?.nickname}</AppText>
        {profile?.weightKg ? (
          <AppText variant="caption" color={colors.textSecondary}>
            Peso para estimativas: {profile.weightKg} kg
          </AppText>
        ) : null}
        <Button label="Editar perfil" icon="create-outline" variant="secondary" onPress={() => router.push('/profile/edit')} />
      </Card>

      <View style={styles.row}>
        <MetricCard icon="walk-outline" label="Corridas" value={String(totals?.activityCount ?? 0)} />
        <MetricCard icon="navigate-outline" label="Distância total" value={formatDistanceKm(totals?.distanceMeters ?? 0)} unit="km" />
      </View>
      <MetricCard icon="time-outline" label="Tempo total em atividade" value={formatDurationShort(totals?.durationMs ?? 0)} />

      <Card style={styles.section}>
        <AppText variant="subheading">Privacidade</AppText>
        <PrivacyItem icon="phone-portrait-outline" text="Seus dados ficam apenas neste iPhone. Não há conta, servidor ou nuvem." />
        <PrivacyItem icon="location-outline" text="A localização só é usada durante uma corrida iniciada por você, com o app aberto." />
        <PrivacyItem icon="cloud-offline-outline" text="Nenhuma coordenada é enviada para servidores externos." />
        <Button
          label="Permissões nos Ajustes do iPhone"
          icon="settings-outline"
          variant="ghost"
          onPress={() => void Linking.openSettings()}
        />
      </Card>

      <Card style={styles.section}>
        <AppText variant="subheading">Dados</AppText>
        <AppText variant="body" color={colors.textSecondary}>
          Apague todas as corridas registradas. Seu perfil continua salvo.
        </AppText>
        <Button label="Apagar histórico" icon="trash-outline" variant="danger" onPress={confirmDeleteHistory} />
      </Card>
    </Screen>
  );
}

function PrivacyItem({ icon, text }: { icon: ComponentProps<typeof Ionicons>['name']; text: string }) {
  return (
    <View style={styles.privacyItem}>
      <Ionicons name={icon} size={18} color={colors.primaryDark} />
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
