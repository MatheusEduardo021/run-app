import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ActivityListItem } from '@/components/cards/ActivityListItem';
import { AppText, Avatar, BrandLogo, EmptyState, PressableScale, Screen, SectionHeader } from '@/components/ui';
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

      <WeekStrip days={week.days} />

      <GoButton onPress={() => router.push('/activity/prepare')} />

      <TotalsCard title="Esta semana" totals={week.totals} />

      <View>
        <SectionHeader
          title="Atividades recentes"
          actionLabel={recentActivities.length > 0 ? 'Ver tudo' : undefined}
          onActionPress={() => router.push('/history')}
        />
        {recent.error ? (
          <EmptyState icon="alert-circle-outline" title="Erro ao carregar" message="Não foi possível ler suas corridas." />
        ) : recentActivities.length === 0 && !recent.isLoading ? (
          <EmptyState
            icon="walk-outline"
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
  list: {
    gap: spacing.sm,
  },
});
