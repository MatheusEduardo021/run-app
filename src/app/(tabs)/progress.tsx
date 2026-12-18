import { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

import { BarChart } from '@/components/charts/BarChart';
import { AppText, Card, Screen, ScreenHeader, SegmentedControl } from '@/components/ui';
import type { DailyTotals, Period } from '@/features/statistics/aggregate';
import { DayDetailCard } from '@/features/statistics/components/DayDetailCard';
import { MonthCalendar } from '@/features/statistics/components/MonthCalendar';
import { PeriodNavigator } from '@/features/statistics/components/PeriodNavigator';
import { TotalsCard } from '@/features/statistics/components/TotalsCard';
import { WeekStrip } from '@/features/statistics/components/WeekStrip';
import { usePeriodStatistics } from '@/features/statistics/usePeriodStatistics';
import { useToday } from '@/hooks/useToday';
import { colors, spacing } from '@/theme';
import { addDays, addMonths, dayKey } from '@/utils/date';
import { formatDistanceKm, formatMonthYear, formatShortDate, formatWeekdayInitial } from '@/utils/format';

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mês' },
];

/**
 * Progresso: totais da semana ou do mês, gráfico de distância por dia
 * e calendário com os dias em que houve corrida. Sem metas ou cobranças.
 */
export default function ProgressScreen() {
  const today = useToday();
  const [period, setPeriod] = useState<Period>('week');
  const [anchor, setAnchor] = useState(today);
  const [selectedKey, setSelectedKey] = useState<string | null>(() => dayKey(today));
  const stats = usePeriodStatistics(period, anchor);

  const isCurrentPeriod = stats.end > today;
  const selectedDay = stats.days.find((day) => day.key === selectedKey) ?? null;

  const changePeriod = (next: Period) => {
    setPeriod(next);
    setAnchor(today);
    setSelectedKey(dayKey(today));
  };

  const shift = (direction: -1 | 1) => {
    setAnchor((current) => (period === 'week' ? addDays(current, 7 * direction) : addMonths(current, direction)));
    setSelectedKey(null);
  };

  const periodLabel =
    period === 'week'
      ? `${formatShortDate(stats.start).slice(0, 5)} – ${formatShortDate(addDays(stats.end, -1)).slice(0, 5)}`
      : formatMonthYear(stats.start);

  const chartData = useMemo(
    () =>
      stats.days.map((day) => ({
        key: day.key,
        label: period === 'week' ? formatWeekdayInitial(day.dayStart) : String(new Date(day.dayStart).getDate()),
        description: formatShortDate(day.dayStart).slice(0, 5),
        value: day.distanceMeters,
      })),
    [stats.days, period],
  );

  const selectDay = (day: DailyTotals) => setSelectedKey(day.key);

  return (
    <Screen>
      <ScreenHeader title="Estatísticas" large />
      <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={changePeriod} />
      <PeriodNavigator label={periodLabel} onPrevious={() => shift(-1)} onNext={() => shift(1)} canGoNext={!isCurrentPeriod} />

      {stats.error ? (
        <AppText variant="body" color={colors.danger}>
          Não foi possível carregar as estatísticas.
        </AppText>
      ) : null}

      <TotalsCard title={period === 'week' ? 'Total da semana' : 'Total do mês'} totals={stats.totals} />

      <Card style={styles.chartCard}>
        <AppText variant="subheading">Distância por dia</AppText>
        <BarChart
          data={chartData}
          selectedKey={selectedKey}
          formatValue={(meters) => `${formatDistanceKm(meters)} km`}
          labelEvery={period === 'week' ? 1 : 5}
        />
      </Card>

      {period === 'week' ? (
        <WeekStrip days={stats.days} selectedKey={selectedKey} onSelectDay={selectDay} />
      ) : (
        <MonthCalendar days={stats.days} selectedKey={selectedKey} onSelectDay={selectDay} />
      )}

      {selectedDay ? <DayDetailCard day={selectedDay} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chartCard: {
    gap: spacing.sm,
  },
});
