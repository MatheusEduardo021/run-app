import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Share, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, EmptyState, Screen, ScreenHeader, SectionHeader } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { ProgressBar } from '@/features/team/components/ProgressBar';
import {
  MAX_TEAM_MEMBERS,
  formatGoalTarget,
  formatKm,
  formatFeedDate,
  formatPeriodRange,
  formatTarget,
  inviteMessage,
  memberValue,
  periodLabel,
  progressRatio,
  remainingLabel,
} from '@/features/team/teamFormat';
import { useTeamGoal } from '@/features/team/useTeamGoals';
import { leaveTeamGoal } from '@/services/api/teamApi';
import { colors, spacing } from '@/theme';
import type { TeamGoal } from '@/types/team';
import { formatDurationShort } from '@/utils/format';
import { parseIdParam } from '@/utils/params';
import { Alert } from '@/utils/alert';

/** Detalhes de uma meta em grupo: progresso do período, quem correu quanto e o convite. */
export default function TeamGoalScreen() {
  const params = useLocalSearchParams<{ id: string; created?: string }>();
  const id = parseIdParam(params.id);
  const { session } = useAuth();
  const { data: progress, error, isLoading, reload } = useTeamGoal(id);
  const today = new Date();

  if (id === null) {
    return (
      <Screen>
        <ScreenHeader title="Meta em grupo" showBack />
        <EmptyState icon="alert" title="Meta não encontrada" message="Identificador inválido." />
      </Screen>
    );
  }

  const invite = (goal: TeamGoal) => {
    const link = Linking.createURL(`/convite/${goal.invite_code}`);
    void Share.share({ message: inviteMessage(goal, link) });
  };

  const confirmLeave = (goal: TeamGoal) => {
    const isLast = goal.member_count <= 1;
    Alert.alert(
      'Sair da meta?',
      isLast
        ? 'Você é a última pessoa: a meta será apagada.'
        : 'Suas corridas deixam de contar para o grupo. Você pode voltar depois com o código.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            if (!session) return;
            try {
              await leaveTeamGoal(session.token, goal.id);
              router.back();
            } catch (caught) {
              Alert.alert('Não foi possível sair', caught instanceof Error ? caught.message : 'Tente novamente.');
            }
          },
        },
      ],
    );
  };

  if (!progress) {
    return (
      <Screen onRefresh={reload}>
        <ScreenHeader title="Meta em grupo" showBack />
        {error ? (
          <EmptyState icon="alert" title="Não foi possível carregar" message={error.message} />
        ) : isLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <EmptyState icon="alert" title="Meta não encontrada" message="Talvez você tenha saído dela." />
        )}
      </Screen>
    );
  }

  const { group } = progress;
  const canInvite = group.member_count < MAX_TEAM_MEMBERS;

  return (
    <Screen onRefresh={reload}>
      <ScreenHeader title={group.name} showBack />

      {params.created === '1' && group.member_count === 1 ? (
        <Card tone="primary" style={styles.card}>
          <AppText variant="subheading" color={colors.textOnPrimary}>
            Meta criada! Agora chame seus amigos 👟
          </AppText>
          <AppText variant="body" color={colors.textOnPrimary}>
            Envie o convite: quem tocar no link (ou digitar o código) entra na meta.
          </AppText>
        </Card>
      ) : null}

      <Card style={styles.card}>
        <AppText variant="label" color={colors.textSecondary}>
          {periodLabel(group.period)} · {formatPeriodRange(progress)}
          {group.includes_bike ? ' · corrida + bike' : ''}
        </AppText>
        <AppText variant="metric">
          {formatTarget(group.target_kind, progress.total)}
          <AppText variant="body" color={colors.textSecondary}>
            {'  '}de {formatGoalTarget(group)}
          </AppText>
        </AppText>
        <ProgressBar ratio={progressRatio(progress.total, group.target_value)} height={14} />
        <AppText variant="bodyStrong" color={progress.completed ? colors.success : colors.textPrimary}>
          {remainingLabel(progress, today)}
        </AppText>
      </Card>

      <View style={styles.section}>
        <SectionHeader title={`Quem já correu · ${group.member_count}/${MAX_TEAM_MEMBERS}`} />
        <Card style={styles.card}>
          {progress.members.map((member) => {
            const value = memberValue(group.target_kind, member);
            return (
              <View key={member.user_id} style={styles.member}>
                <View style={styles.memberRow}>
                  <AppText variant="bodyStrong" style={styles.flex} numberOfLines={1}>
                    {member.is_me ? `${member.display_name} (você)` : member.display_name}
                  </AppText>
                  <AppText variant="body" color={colors.textSecondary}>
                    {formatTarget(group.target_kind, value)}
                    {group.target_kind === 'distance' ? ` · ${member.run_count}x` : ''}
                  </AppText>
                </View>
                <ProgressBar
                  ratio={progressRatio(value, group.target_value)}
                  height={6}
                  color={member.is_me ? colors.primary : colors.primaryMuted}
                />
              </View>
            );
          })}
        </Card>
      </View>

      <Card style={styles.card}>
        <AppText variant="subheading">Convite</AppText>
        <AppText variant="metric" style={styles.code} selectable>
          {group.invite_code}
        </AppText>
        {canInvite ? (
          <Button label="Convidar amigo" icon="share" onPress={() => invite(group)} />
        ) : (
          <AppText variant="caption" color={colors.textMuted}>
            A meta já tem {MAX_TEAM_MEMBERS} pessoas.
          </AppText>
        )}
      </Card>

      <View style={styles.section}>
        <SectionHeader title="Corridas do período" />
        {progress.feed.length === 0 ? (
          <EmptyState icon="run" title="Ninguém correu ainda" message="A primeira corrida do período abre o placar!" />
        ) : (
          <Card style={styles.card}>
            {progress.feed.map((item) => (
              <View key={`${item.display_name}-${item.started_at_ms}`} style={styles.memberRow}>
                <AppText variant="body" style={styles.flex} numberOfLines={1}>
                  <AppText variant="bodyStrong">{item.is_me ? 'Você' : item.display_name}</AppText>{' '}
                  {item.kind === 'bike' ? 'pedalou' : 'correu'}{' '}
                  {formatKm(item.distance_m)} km em {formatDurationShort(item.duration_ms)}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {formatFeedDate(item.local_date)}
                </AppText>
              </View>
            ))}
          </Card>
        )}
      </View>

      <AppText variant="caption" color={colors.textMuted}>
        Só o resumo das corridas (data, distância e tempo) é compartilhado com o grupo. O percurso fica só no seu
        celular.
      </AppText>

      <Button label="Sair da meta" variant="ghost" onPress={() => confirmLeave(group)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  section: {
    gap: spacing.sm,
  },
  member: {
    gap: spacing.xxs,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  code: {
    letterSpacing: 6,
    textAlign: 'center',
  },
});
