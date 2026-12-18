import { StyleSheet, View } from 'react-native';

import { AppText, PressableScale } from '@/components/ui';
import { useToday } from '@/hooks/useToday';
import { colors, spacing } from '@/theme';
import { isSameDay } from '@/utils/date';
import { formatWeekdayInitial } from '@/utils/format';
import { selectionFeedback } from '@/utils/haptics';
import type { DailyTotals } from '../aggregate';

type WeekStripProps = {
  days: DailyTotals[];
  selectedKey?: string | null;
  onSelectDay: (day: DailyTotals) => void;
};

const CIRCLE = 34;

/**
 * Faixa com os 7 dias da semana em "pílulas" verticais:
 * letra do dia em cima e o número num círculo mais escuro.
 * - Dia selecionado (ou hoje): pílula verde-energia, círculo escuro.
 * - Dia com corrida: pontinho verde embaixo do número.
 * Todo dia é tocável.
 */
export function WeekStrip({ days, selectedKey, onSelectDay }: WeekStripProps) {
  const today = useToday();

  return (
    <View style={styles.row}>
      {days.map((day) => {
        const isToday = isSameDay(day.dayStart, today);
        const isSelected = selectedKey ? day.key === selectedKey : isToday;
        const hasActivity = day.activityCount > 0;
        const dayNumber = new Date(day.dayStart).getDate();

        return (
          <PressableScale
            key={day.key}
            onPress={() => {
              selectionFeedback();
              onSelectDay(day);
            }}
            style={[styles.pill, isSelected && styles.pillSelected]}
            pressedScale={0.92}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`Dia ${dayNumber}${isToday ? ', hoje' : ''}${hasActivity ? ', com corrida' : ''}`}
          >
            <AppText variant="bodyStrong" color={isSelected ? colors.textOnPrimary : colors.textSecondary}>
              {formatWeekdayInitial(day.dayStart)}
            </AppText>
            <View style={[styles.circle, isSelected && styles.circleSelected]}>
              <AppText variant="bodyStrong" color={isSelected ? colors.textOnDark : colors.textPrimary}>
                {dayNumber}
              </AppText>
            </View>
            <View style={[styles.dot, hasActivity && { backgroundColor: isSelected ? colors.brandDeep : colors.primary }]} />
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  pill: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    borderRadius: 999,
    backgroundColor: colors.weekPill,
  },
  pillSelected: {
    backgroundColor: colors.primary,
  },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.weekCircle,
  },
  circleSelected: {
    backgroundColor: colors.brandDeep,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
});
