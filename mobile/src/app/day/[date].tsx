import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EmptyState, Screen, ScreenHeader } from '@/components/ui';
import { DayRunCard } from '@/features/history/components/DayRunCard';
import { useDayActivities } from '@/features/history/useDayActivities';
import { sumTotals } from '@/features/statistics/aggregate';
import { TotalsCard } from '@/features/statistics/components/TotalsCard';
import { spacing } from '@/theme';
import { formatDayMonth } from '@/utils/format';
import { parseDayParam } from '@/utils/params';

/**
 * Tela de UM dia (aberta ao tocar num dia da semana na Início ou no Progresso):
 * total de km/tempo/energia do dia e cada corrida com o trajeto no mapa.
 */
export default function DayScreen() {
  const params = useLocalSearchParams<{ date: string }>();
  const dayStart = parseDayParam(params.date);

  if (dayStart === null) {
    return (
      <Screen>
        <ScreenHeader title="Dia" showBack />
        <EmptyState icon="alert" title="Dia inválido" message="Não foi possível abrir esta data." />
      </Screen>
    );
  }

  return <DayContent dayStart={dayStart} />;
}

function DayContent({ dayStart }: { dayStart: number }) {
  const { data, error, isLoading } = useDayActivities(dayStart);
  const activities = data ?? [];

  return (
    <Screen>
      <ScreenHeader title={formatDayMonth(dayStart)} showBack />

      {error ? (
        <EmptyState icon="alert" title="Erro ao carregar" message="Não foi possível ler as corridas deste dia." />
      ) : activities.length === 0 && !isLoading ? (
        <EmptyState icon="run" title="Nenhuma corrida neste dia" message="Os dias com corrida têm um pontinho verde na semana." />
      ) : (
        <>
          <TotalsCard title="Total do dia" totals={sumTotals(activities)} />
          <View style={styles.list}>
            {activities.map((activity) => (
              <DayRunCard
                key={activity.id}
                activity={activity}
                onPress={() => router.push({ pathname: '/history/[id]', params: { id: String(activity.id) } })}
              />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
});
