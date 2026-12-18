import { StyleSheet, View } from 'react-native';

import { AppText, Card, PressableScale } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { useToday } from '@/hooks/useToday';
import { addDays, isSameDay, startOfWeek } from '@/utils/date';
import { formatWeekdayInitial } from '@/utils/format';
import { selectionFeedback } from '@/utils/haptics';
import type { DailyTotals } from '../aggregate';

type MonthCalendarProps = {
  days: DailyTotals[];
  selectedKey: string | null;
  onSelectDay: (day: DailyTotals) => void;
};

const WEEK_LENGTH = 7;

/**
 * Calendário mensal: dias com corrida ficam azuis (como na referência).
 * Células vazias antes do dia 1 alinham o mês com o dia da semana correto.
 */
export function MonthCalendar({ days, selectedKey, onSelectDay }: MonthCalendarProps) {
  const today = useToday();
  if (days.length === 0) return null;

  const leadingBlanks = new Date(days[0].dayStart).getDay();
  const cells: (DailyTotals | null)[] = [...Array<null>(leadingBlanks).fill(null), ...days];
  while (cells.length % WEEK_LENGTH !== 0) cells.push(null);

  const weeks: (DailyTotals | null)[][] = [];
  for (let i = 0; i < cells.length; i += WEEK_LENGTH) weeks.push(cells.slice(i, i + WEEK_LENGTH));

  const firstWeekStart = startOfWeek(days[0].dayStart);

  return (
    <Card style={styles.card}>
      <View style={styles.week}>
        {Array.from({ length: WEEK_LENGTH }, (_, index) => (
          <AppText key={index} variant="caption" color={colors.textSecondary} align="center" style={styles.cell}>
            {formatWeekdayInitial(addDays(firstWeekStart, index))}
          </AppText>
        ))}
      </View>
      {weeks.map((week, weekIndex) => (
        <View key={weekIndex} style={styles.week}>
          {week.map((day, dayIndex) => {
            if (!day) return <View key={`blank-${dayIndex}`} style={styles.cell} />;
            const hasActivity = day.activityCount > 0;
            const isSelected = day.key === selectedKey;
            const isToday = isSameDay(day.dayStart, today);
            return (
              <View key={day.key} style={styles.cell}>
                <PressableScale
                  onPress={() => {
                    selectionFeedback();
                    onSelectDay(day);
                  }}
                  style={[
                    styles.dayCircle,
                    hasActivity && styles.dayActive,
                    isSelected && styles.daySelected,
                    isToday && !hasActivity && styles.dayToday,
                  ]}
                  accessibilityLabel={`Dia ${new Date(day.dayStart).getDate()}${hasActivity ? ', com corrida' : ''}`}
                >
                  <AppText variant="bodyStrong" color={hasActivity ? colors.textOnPrimary : colors.textPrimary}>
                    {new Date(day.dayStart).getDate()}
                  </AppText>
                </PressableScale>
              </View>
            );
          })}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  week: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
  },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  dayActive: {
    backgroundColor: colors.primary,
  },
  daySelected: {
    borderWidth: 3,
    borderColor: colors.textPrimary,
  },
  dayToday: {
    borderWidth: 2,
    borderColor: colors.primaryDark,
  },
});
