import { StyleSheet, View } from 'react-native';

import { AppText, PressableScale } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import { useToday } from '@/hooks/useToday';
import { isSameDay } from '@/utils/date';
import { formatWeekdayInitial } from '@/utils/format';
import { selectionFeedback } from '@/utils/haptics';
import type { DailyTotals } from '../aggregate';

type WeekStripProps = {
  days: DailyTotals[];
  selectedKey?: string | null;
  onSelectDay?: (day: DailyTotals) => void;
};

/**
 * Faixa com os 7 dias da semana (como na referência visual).
 * Dia de hoje fica verde; dias com corrida ganham um pontinho.
 */
export function WeekStrip({ days, selectedKey, onSelectDay }: WeekStripProps) {
  const today = useToday();

  return (
    <View style={styles.row}>
      {days.map((day) => {
        const isToday = isSameDay(day.dayStart, today);
        const isSelected = selectedKey ? day.key === selectedKey : isToday;
        const hasActivity = day.activityCount > 0;
        const foreground = isSelected ? colors.textOnDark : colors.textPrimary;

        return (
          <PressableScale
            key={day.key}
            disabled={!onSelectDay}
            onPress={() => {
              selectionFeedback();
              onSelectDay?.(day);
            }}
            style={[styles.day, isSelected && styles.daySelected]}
            accessibilityLabel={`Dia ${new Date(day.dayStart).getDate()}${hasActivity ? ', com corrida' : ''}`}
          >
            <AppText variant="caption" color={isSelected ? colors.textOnPrimary : colors.textSecondary}>
              {formatWeekdayInitial(day.dayStart)}
            </AppText>
            <View style={[styles.dateCircle, isSelected && styles.dateCircleSelected]}>
              <AppText variant="bodyStrong" color={foreground}>
                {new Date(day.dayStart).getDate()}
              </AppText>
            </View>
            <View style={[styles.dot, hasActivity && { backgroundColor: isSelected ? colors.brandDeep : colors.primaryDark }]} />
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.xxs + 2,
  },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xxs,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dateCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  dateCircleSelected: {
    backgroundColor: colors.brandDeep,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'transparent',
  },
});
