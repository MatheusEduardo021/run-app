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

const CIRCLE = 40;

/**
 * Faixa simples com os 7 dias da semana, no estilo do calendário do iPhone:
 * letra do dia em cima e o número num círculo.
 * - Dia selecionado: círculo verde cheio.
 * - Hoje (quando não selecionado): só o contorno verde.
 * - Dia com corrida: pontinho verde embaixo.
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
            style={styles.day}
            pressedScale={0.9}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`Dia ${dayNumber}${isToday ? ', hoje' : ''}${hasActivity ? ', com corrida' : ''}`}
          >
            <AppText variant="caption" color={isToday || isSelected ? colors.primary : colors.textMuted}>
              {formatWeekdayInitial(day.dayStart)}
            </AppText>
            <View style={[styles.circle, isToday && styles.circleToday, isSelected && styles.circleSelected]}>
              <AppText variant="bodyStrong" color={isSelected ? colors.textOnPrimary : colors.textPrimary}>
                {dayNumber}
              </AppText>
            </View>
            <View style={[styles.dot, hasActivity && styles.dotActive]} />
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xxs + 2,
    paddingVertical: spacing.xxs,
  },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  circleToday: {
    borderColor: colors.primary,
  },
  circleSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  dotActive: {
    backgroundColor: colors.primary,
  },
});
