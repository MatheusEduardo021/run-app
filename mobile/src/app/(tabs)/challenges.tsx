import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText, Card, EmptyState, Screen, ScreenHeader, SectionHeader } from '@/components/ui';
import { AchievementTile } from '@/features/challenges/components/AchievementTile';
import { LevelCard } from '@/features/challenges/components/LevelCard';
import { MissionRow } from '@/features/challenges/components/MissionRow';
import { useChallenges } from '@/features/challenges/useChallenges';
import { TeamGoalsSection } from '@/features/team/components/TeamGoalsSection';
import { useTeamGoals } from '@/features/team/useTeamGoals';
import { useToday } from '@/hooks/useToday';
import { colors, spacing } from '@/theme';

/**
 * Desafios: o "joguinho" do Run!. Pontos, nível, sequência de semanas,
 * missões da semana e conquistas, tudo calculado das corridas reais.
 */
export default function ChallengesScreen() {
  const now = useToday();
  const { data: state, error, isLoading, reload } = useChallenges(now);
  const teamGoals = useTeamGoals();
  const refreshAll = () => Promise.all([teamGoals.reload(), reload()]);

  // Conquistas em duas colunas.
  const achievementRows = state
    ? state.achievements.reduce<(typeof state.achievements)[]>((rows, achievement, index) => {
        if (index % 2 === 0) rows.push([achievement]);
        else rows[rows.length - 1].push(achievement);
        return rows;
      }, [])
    : [];
  const unlockedCount = state?.achievements.filter((achievement) => achievement.unlocked).length ?? 0;
  const missionsDone = state?.missions.filter((mission) => mission.done).length ?? 0;

  return (
    <Screen onRefresh={refreshAll}>
      <ScreenHeader title="Desafios" large />

      <TeamGoalsSection query={teamGoals} />

      {error ? (
        <EmptyState icon="alert" title="Erro ao carregar" message="Não foi possível calcular seus pontos." />
      ) : !state ? (
        isLoading ? <ActivityIndicator color={colors.primary} /> : null
      ) : (
        <>
          <LevelCard state={state} />

          <View style={styles.section}>
            <SectionHeader title={`Missões da semana · ${missionsDone}/${state.missions.length}`} />
            <Card style={styles.missions}>
              {state.missions.map((mission) => (
                <MissionRow key={mission.id} mission={mission} />
              ))}
              <AppText variant="caption" color={colors.textMuted}>
                As missões renovam todo domingo.
              </AppText>
            </Card>
          </View>

          <View style={styles.section}>
            <SectionHeader title={`Conquistas · ${unlockedCount}/${state.achievements.length}`} />
            {achievementRows.map((row) => (
              <View key={row[0].id} style={styles.achievementRow}>
                {row.map((achievement) => (
                  <AchievementTile key={achievement.id} achievement={achievement} />
                ))}
                {row.length === 1 ? <View style={styles.flex} /> : null}
              </View>
            ))}
          </View>

          <Card tone="muted" style={styles.howTo}>
            <AppText variant="subheading">Como ganhar pontos</AppText>
            <AppText variant="body" color={colors.textSecondary}>
              • Cada corrida: 10 pontos + 10 por km.{'\n'}• Missões da semana e conquistas dão pontos extras.{'\n'}• Com
              meta semanal: +100 ao bater a meta e 10 pontos por km bônus.{'\n'}• Os pontos vêm só das suas corridas
              reais. Descanso também faz parte do treino. 💚
            </AppText>
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  missions: {
    gap: spacing.lg,
  },
  achievementRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  howTo: {
    gap: spacing.xs,
  },
  flex: {
    flex: 1,
  },
});
