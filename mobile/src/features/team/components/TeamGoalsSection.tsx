import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, SectionHeader } from '@/components/ui';
import { NetworkError } from '@/services/api/apiClient';
import { colors, spacing } from '@/theme';
import type { useTeamGoals } from '../useTeamGoals';
import { TeamGoalCard } from './TeamGoalCard';

/**
 * Seção "Metas em grupo" da aba Desafios: metas com amigos, em que a soma de todos
 * precisa bater o alvo da semana ou do mês.
 */
export function TeamGoalsSection({ query }: { query: ReturnType<typeof useTeamGoals> }) {
  const { data: goals, error, isLoading, reload } = query;
  const today = new Date();

  return (
    <View style={styles.section}>
      <SectionHeader title="Metas em grupo" actionLabel="Entrar com código" onActionPress={() => router.push('/team/join')} />

      {error ? (
        <Card style={styles.card}>
          <AppText variant="body" color={colors.textSecondary}>
            {error instanceof NetworkError ? error.message : 'Não foi possível carregar as metas em grupo.'}
          </AppText>
          <Button label="Tentar de novo" variant="ghost" onPress={() => void reload()} />
        </Card>
      ) : goals === undefined ? (
        isLoading ? <ActivityIndicator color={colors.primary} /> : null
      ) : goals.length === 0 ? (
        <Card style={styles.card}>
          <AppText variant="subheading">Corram juntos, cada um no seu horário</AppText>
          <AppText variant="body" color={colors.textSecondary}>
            Crie uma meta com até 4 amigos, como 30 km na semana. Cada corrida de vocês soma, e todos acompanham o
            progresso. Só o resumo das corridas é compartilhado, nunca o percurso.
          </AppText>
          <Button label="Criar meta em grupo" icon="plus" onPress={() => router.push('/team/new')} />
        </Card>
      ) : (
        <>
          {goals.map((progress) => (
            <TeamGoalCard key={progress.group.id} progress={progress} today={today} />
          ))}
          <Button label="Criar outra meta" icon="plus" variant="secondary" onPress={() => router.push('/team/new')} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  card: {
    gap: spacing.sm,
  },
});
