import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActivityListItem } from '@/components/cards/ActivityListItem';
import { MapBackdrop } from '@/components/decor/MapBackdrop';
import {
  AppText,
  Avatar,
  BrandLogo,
  EmptyState,
  PressableScale,
  Screen,
  SectionHeader,
  SegmentedControl,
} from '@/components/ui';
import { GoalCard } from '@/features/goals/components/GoalCard';
import { useWeeklyGoal } from '@/features/goals/useWeeklyGoal';
import { useActivityList } from '@/features/history/useActivityList';
import { formatWeekRange } from '@/features/history/weeks';
import { useProfile } from '@/features/profile/ProfileProvider';
import { useToday } from '@/hooks/useToday';
import { GoButton } from '@/features/running/components/GoButton';
import { TotalsCard } from '@/features/statistics/components/TotalsCard';
import { WeekStrip } from '@/features/statistics/components/WeekStrip';
import { usePeriodStatistics } from '@/features/statistics/usePeriodStatistics';
import { colors, spacing } from '@/theme';
import { addDays, startOfWeek } from '@/utils/date';
import { formatLongDate, greetingForHour } from '@/utils/format';

const RECENT_LIMIT = 3;

type WeekChoice = 'current' | 'last';
const WEEK_OPTIONS: { value: WeekChoice; label: string }[] = [
  { value: 'current', label: 'Atual' },
  { value: 'last', label: 'Semana passada' },
];

/** Home: saudação, semana atual, botão GO!, totais da semana e corridas recentes. */
export default function HomeScreen() {
  const { profile } = useProfile();
  const now = useToday();
  const [weekChoice, setWeekChoice] = useState<WeekChoice>('current');
  // "Semana passada" = qualquer instante da semana anterior (domingo a sábado).
  const weekAnchor = weekChoice === 'current' ? now : addDays(startOfWeek(now), -7);
  const week = usePeriodStatistics('week', weekAnchor);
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

      <SegmentedControl options={WEEK_OPTIONS} value={weekChoice} onChange={setWeekChoice} />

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
        title={weekChoice === 'current' ? 'Esta semana' : `Semana passada · ${formatWeekRange(week.start)}`}
        totals={week.totals}
        emptyMessage={
          weekChoice === 'current'
            ? 'Comece a sua semana, registrando sua primeira corrida!'
            : 'Nenhuma atividade na semana passada.'
        }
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
