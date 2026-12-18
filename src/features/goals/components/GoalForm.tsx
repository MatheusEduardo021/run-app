import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { AppIcon, AppText, Button, Card, SegmentedControl, Stepper } from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { WeeklyGoal } from '@/types/goal';
import { formatGoalDistance, runsLabel } from '../goalProgress';

const REMINDER_HOURS = ['7', '12', '18', '20'] as const;
type ReminderHour = (typeof REMINDER_HOURS)[number];

const DEFAULT_GOAL: WeeklyGoal = { runsPerWeek: 3, minDistanceMeters: 5000, remindersEnabled: true, reminderHour: 18 };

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
  const [reminderHour, setReminderHour] = useState<ReminderHour>(
    REMINDER_HOURS.find((hour) => Number(hour) === start.reminderHour) ?? '18',
  );

  const save = () =>
    onSave({ runsPerWeek, minDistanceMeters: Math.round(minKm * 1000), remindersEnabled, reminderHour: Number(reminderHour) });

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
              Um aviso por dia neste horário até a meta da semana ser batida.
            </AppText>
            <SegmentedControl
              options={REMINDER_HOURS.map((hour) => ({ value: hour, label: `${hour}h` }))}
              value={reminderHour}
              onChange={setReminderHour}
            />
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
