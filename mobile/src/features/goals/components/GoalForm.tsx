import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { AppIcon, AppText, Button, Card, SegmentedControl, Stepper, TimePicker } from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { WeeklyGoal } from '@/types/goal';
import { formatGoalDistance, formatReminderTime, runsLabel } from '../goalProgress';

/** Atalhos de horário (hora cheia) + "Outro", que abre o seletor de horário. */
const PRESET_HOURS = ['7', '12', '18', '20'] as const;
type ReminderOption = (typeof PRESET_HOURS)[number] | 'custom';
const REMINDER_OPTIONS: { value: ReminderOption; label: string }[] = [
  ...PRESET_HOURS.map((hour) => ({ value: hour, label: `${hour}h` })),
  { value: 'custom', label: 'Outro' },
];

const DEFAULT_GOAL: WeeklyGoal = {
  runsPerWeek: 3,
  minDistanceMeters: 5000,
  remindersEnabled: true,
  reminderHour: 18,
  reminderMinute: 0,
  includesBike: false,
};

const presetFor = (hour: number, minute: number): ReminderOption =>
  (minute === 0 && PRESET_HOURS.find((preset) => Number(preset) === hour)) || 'custom';

type GoalFormProps = {
  initialGoal: WeeklyGoal | null;
  isSaving: boolean;
  onSave: (goal: WeeklyGoal) => void;
  onRemove?: () => void;
};

/** Formulário da meta semanal: quantas corridas, distância mínima e lembretes. */
export function GoalForm({ initialGoal, isSaving, onSave, onRemove }: GoalFormProps) {
  const start = initialGoal ?? DEFAULT_GOAL;
  const [runsPerWeek, setRunsPerWeek] = useState(start.runsPerWeek);
  const [minKm, setMinKm] = useState(start.minDistanceMeters / 1000);
  const [remindersEnabled, setRemindersEnabled] = useState(start.remindersEnabled);
  const [includesBike, setIncludesBike] = useState(start.includesBike);
  const [time, setTime] = useState({ hour: start.reminderHour, minute: start.reminderMinute });
  const [option, setOption] = useState<ReminderOption>(() => presetFor(start.reminderHour, start.reminderMinute));

  const chooseOption = (next: ReminderOption) => {
    setOption(next);
    if (next !== 'custom') setTime({ hour: Number(next), minute: 0 });
  };

  const save = () =>
    onSave({
      runsPerWeek,
      minDistanceMeters: Math.round(minKm * 1000),
      remindersEnabled,
      reminderHour: time.hour,
      reminderMinute: time.minute,
      includesBike,
    });

  return (
    <View style={styles.container}>
      <Card style={styles.section}>
        <AppText variant="subheading">Corridas por semana</AppText>
        <Stepper
          value={runsPerWeek}
          min={1}
          max={7}
          format={(value) => String(value)}
          onChange={setRunsPerWeek}
          accessibilityLabel="Corridas por semana"
        />
      </Card>

      <Card style={styles.section}>
        <AppText variant="subheading">Distância mínima por corrida</AppText>
        <Stepper
          value={minKm}
          min={1}
          max={42}
          step={0.5}
          format={(value) => formatGoalDistance(value * 1000)}
          onChange={setMinKm}
          accessibilityLabel="Distância mínima por corrida"
        />
        <View style={styles.bonusHint}>
          <AppIcon name="bonus" size={16} color={colors.primary} />
          <AppText variant="caption" color={colors.textSecondary} style={styles.flex}>
            Bônus: o que passar de {formatGoalDistance(minKm * 1000)} numa corrida vira km bônus. Corridas além da
            meta da semana são corridas bônus.
          </AppText>
        </View>
      </Card>

      <Card style={styles.section}>
        <View style={styles.switchRow}>
          <AppIcon name="bike" size={18} color={colors.primary} />
          <AppText variant="subheading" style={styles.flex}>
            Pedaladas contam
          </AppText>
          <Switch
            value={includesBike}
            onValueChange={setIncludesBike}
            trackColor={{ true: colors.primary, false: colors.surfaceMuted }}
            accessibilityLabel="Pedaladas contam para a meta"
          />
        </View>
        <AppText variant="caption" color={colors.textSecondary}>
          {includesBike
            ? 'Corridas e pedaladas valem para a meta (com a mesma distância mínima).'
            : 'Só corridas valem para a meta. Pedaladas aparecem no histórico, mas não contam.'}
        </AppText>
      </Card>

      <Card style={styles.section}>
        <View style={styles.switchRow}>
          <AppIcon name="bell" size={18} color={colors.primary} />
          <AppText variant="subheading" style={styles.flex}>
            Lembretes
          </AppText>
          <Switch
            value={remindersEnabled}
            onValueChange={setRemindersEnabled}
            trackColor={{ true: colors.primary, false: colors.surfaceMuted }}
            accessibilityLabel="Ativar lembretes"
          />
        </View>
        {remindersEnabled ? (
          <>
            <AppText variant="caption" color={colors.textSecondary}>
              Um aviso por dia às {formatReminderTime(time.hour, time.minute)} até a meta da semana ser batida.
            </AppText>
            <SegmentedControl options={REMINDER_OPTIONS} value={option} onChange={chooseOption} />
            {option === 'custom' ? (
              <TimePicker hour={time.hour} minute={time.minute} onChange={(hour, minute) => setTime({ hour, minute })} />
            ) : null}
          </>
        ) : null}
      </Card>

      <AppText variant="body" color={colors.textSecondary} align="center">
        Meta: {runsLabel(runsPerWeek)} de pelo menos {formatGoalDistance(minKm * 1000)} por semana.
      </AppText>

      <Button label="Salvar meta" icon="checkmark" onPress={save} loading={isSaving} />
      {onRemove ? <Button label="Remover meta" icon="trash" variant="ghost" onPress={onRemove} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  section: {
    gap: spacing.md,
  },
  bonusHint: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'flex-start',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
