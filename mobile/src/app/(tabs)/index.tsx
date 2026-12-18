import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ActivityListItem } from '@/components/cards/ActivityListItem';
import { MapBackdrop } from '@/components/decor/MapBackdrop';
import { AppText, Avatar, BrandLogo, EmptyState, PressableScale, Screen, SectionHeader } from '@/components/ui';
import { GoalCard } from '@/features/goals/components/GoalCard';
import { useWeeklyGoal } from '@/features/goals/useWeeklyGoal';
import { useActivityList } from '@/features/history/useActivityList';
import { useProfile } from '@/features/profile/ProfileProvider';
import { useToday } from '@/hooks/useToday';
import { GoButton } from '@/features/running/components/GoButton';
import { TotalsCard } from '@/features/statistics/components/TotalsCard';
import { WeekStrip } from '@/features/statistics/components/WeekStrip';
import { usePeriodStatistics } from '@/features/statistics/usePeriodStatistics';
import { colors, spacing } from '@/theme';
import { formatLongDate, greetingForHour } from '@/utils/format';

const RECENT_LIMIT = 3;

/** Home: saudação, semana atual, botão GO!, totais da semana e corridas recentes. */
export default function HomeScreen() {
  const { profile } = useProfile();
  const now = useToday();
  const week = usePeriodStatistics('week', now);
  const recent = useActivityList(RECENT_LIMIT);
  const goal = useWeeklyGoal(now);
  const recentActivities = recent.data ?? [];

  return (
    <Screen>
      <View style={styles.header}>
        <PressableScale onPress={() => router.push('/profile')} accessibilityLabel="Abrir perfil">
          <Avatar uri={profile?.avatarUri ?? null} name={profile?.nickname ?? ''} size={52} />
        </PressableScale>
        <View style={styles.headerText}>
          <AppText variant="caption" color={colors.textSecondary}>
            {formatLongDate(now)}
          </AppText>
          <AppText variant="heading" numberOfLines={1}>
            {greetingForHour(new Date(now).getHours())}, {profile?.nickname}
          </AppText>
        </View>
        <BrandLogo variant="mark" height={22} />
      </View>

      {/* Tocar num dia abre a tela com as corridas daquele dia. */}
      <WeekStrip
        days={week.days}
        selectedKey={null}
        onSelectDay={(day) => router.push({ pathname: '/day/[date]', params: { date: day.key } })}
      />

      <View style={styles.hero}>
        <MapBackdrop style={styles.heroBackdrop} />
        <GoButton onPress={() => router.push('/activity/prepare')} />
      </View>

      <TotalsCard
        title="Esta semana"
        totals={week.totals}
        emptyMessage="Comece a sua semana, registrando sua primeira corrida!"
      />

      {goal.isLoading && goal.data === undefined ? null : (
        <GoalCard progress={goal.data ?? null} onPress={() => router.push('/goal')} />
      )}

      <View>
        <SectionHeader
          title="Atividades recentes"
          actionLabel={recentActivities.length > 0 ? 'Ver tudo' : undefined}
          onActionPress={() => router.push('/history')}
        />
        {recent.error ? (
          <EmptyState icon="alert" title="Erro ao carregar" message="Não foi possível ler suas corridas." />
        ) : recentActivities.length === 0 && !recent.isLoading ? (
          <EmptyState
            icon="run"
            title="Nenhuma corrida ainda"
            message="Toque em GO! para registrar sua primeira corrida."
          />
        ) : (
          <View style={styles.list}>
            {recentActivities.map((activity) => (
              <ActivityListItem
                key={activity.id}
                activity={activity}
                onPress={() => router.push({ pathname: '/history/[id]', params: { id: String(activity.id) } })}
              />
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  headerText: {
    flex: 1,
  },
  hero: {
    height: 340,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: -spacing.lg,
  },
  // O mapa vai de borda a borda da tela (ignora o recuo lateral da página).
  heroBackdrop: {
    left: -spacing.lg,
    right: -spacing.lg,
  },
  list: {
    gap: spacing.sm,
  },
});
