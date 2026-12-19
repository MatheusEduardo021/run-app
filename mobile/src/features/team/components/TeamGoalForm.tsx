import { useState } from 'react';
import { StyleSheet, Switch, TextInput, View } from 'react-native';

import { AppIcon, AppText, Button, Card, SegmentedControl, Stepper } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/theme';
import type { TeamPeriod, TeamTargetKind } from '@/types/team';
import { formatTarget } from '../teamFormat';

export type TeamGoalFormValues = {
  name: string;
  period: TeamPeriod;
  targetKind: TeamTargetKind;
  /** km (distância) ou número de corridas. */
  targetAmount: number;
  /** Pedaladas também contam. */
  includesBike: boolean;
};

const NAME_MAX_LENGTH = 40;

// Sugestões iniciais ao trocar período/tipo.
const DEFAULT_TARGET: Record<TeamTargetKind, Record<TeamPeriod, number>> = {
  distance: { week: 30, month: 100 },
  runs: { week: 6, month: 20 },
};

const STEPPER: Record<TeamTargetKind, { min: number; max: number; step: number }> = {
  distance: { min: 5, max: 1000, step: 5 },
  runs: { min: 1, max: 100, step: 1 },
};

type TeamGoalFormProps = {
  isSaving: boolean;
  onSubmit: (values: TeamGoalFormValues) => void;
};

/** Formulário de uma meta em grupo: nome, período e alvo (distância ou corridas). */
export function TeamGoalForm({ isSaving, onSubmit }: TeamGoalFormProps) {
  const [name, setName] = useState('');
  const [period, setPeriod] = useState<TeamPeriod>('week');
  const [targetKind, setTargetKind] = useState<TeamTargetKind>('distance');
  const [targetAmount, setTargetAmount] = useState(DEFAULT_TARGET.distance.week);
  const [nameError, setNameError] = useState<string | null>(null);
  const [includesBike, setIncludesBike] = useState(false);

  const changePeriod = (next: TeamPeriod) => {
    setPeriod(next);
    setTargetAmount(DEFAULT_TARGET[targetKind][next]);
  };

  const changeKind = (next: TeamTargetKind) => {
    setTargetKind(next);
    setTargetAmount(DEFAULT_TARGET[next][period]);
  };

  const submit = () => {
    if (!name.trim()) {
      setNameError('Dê um nome para a meta.');
      return;
    }
    setNameError(null);
    onSubmit({ name: name.trim(), period, targetKind, targetAmount, includesBike });
  };

  const limits = STEPPER[targetKind];
  const targetValue = targetKind === 'distance' ? targetAmount * 1000 : targetAmount;

  return (
    <View style={styles.container}>
      <Card style={styles.fields}>
        <View style={styles.field}>
          <AppText variant="label" color={colors.textSecondary}>
            Nome da meta
          </AppText>
          <TextInput
            keyboardAppearance="dark"
            value={name}
            onChangeText={setName}
            placeholder="Ex.: Dupla do parque"
            placeholderTextColor={colors.textMuted}
            maxLength={NAME_MAX_LENGTH}
            autoCapitalize="sentences"
            returnKeyType="done"
            style={[styles.input, nameError ? styles.inputError : null]}
          />
          {nameError ? (
            <AppText variant="caption" color={colors.danger}>
              {nameError}
            </AppText>
          ) : null}
        </View>

        <View style={styles.field}>
          <AppText variant="label" color={colors.textSecondary}>
            Período
          </AppText>
          <SegmentedControl
            options={[
              { value: 'week', label: 'Semana' },
              { value: 'month', label: 'Mês' },
            ]}
            value={period}
            onChange={changePeriod}
          />
        </View>

        <View style={styles.field}>
          <AppText variant="label" color={colors.textSecondary}>
            Contar por
          </AppText>
          <SegmentedControl
            options={[
              { value: 'distance', label: 'Distância' },
              { value: 'runs', label: 'Corridas' },
            ]}
            value={targetKind}
            onChange={changeKind}
          />
        </View>

        <View style={styles.field}>
          <AppText variant="label" color={colors.textSecondary}>
            Alvo do grupo
          </AppText>
          <Stepper
            value={targetAmount}
            min={limits.min}
            max={limits.max}
            step={limits.step}
            format={(value) => (targetKind === 'distance' ? `${value} km` : formatTarget('runs', value))}
            onChange={setTargetAmount}
            accessibilityLabel="Alvo do grupo"
          />
          <AppText variant="caption" color={colors.textMuted}>
            A soma de todos precisa chegar a {formatTarget(targetKind, targetValue)} por{' '}
            {period === 'week' ? 'semana (domingo a sábado)' : 'mês'}. Só contam atividades feitas depois de cada um
            entrar.
          </AppText>
        </View>

        <View style={styles.field}>
          <View style={styles.switchRow}>
            <AppIcon name="bike" size={18} color={colors.primary} />
            <AppText variant="bodyStrong" style={styles.flex}>
              Pedaladas contam
            </AppText>
            <Switch
              value={includesBike}
              onValueChange={setIncludesBike}
              trackColor={{ true: colors.primary, false: colors.surfaceMuted }}
              accessibilityLabel="Pedaladas contam para a meta do grupo"
            />
          </View>
          <AppText variant="caption" color={colors.textMuted}>
            {includesBike ? 'Corridas e pedaladas somam para o grupo.' : 'Só corridas somam. Pedaladas ficam de fora.'}
          </AppText>
        </View>
      </Card>

      <Button label="Criar e convidar" icon="checkmark" onPress={submit} loading={isSaving} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
  },
  fields: {
    gap: spacing.lg,
  },
  field: {
    gap: spacing.xs,
  },
  input: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputError: {
    borderColor: colors.danger,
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
