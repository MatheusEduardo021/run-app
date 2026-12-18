import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText, Card } from '@/components/ui';
import { TRACKING } from '@/constants/tracking';
import { colors, spacing } from '@/theme';
import type { ReadinessStep } from '../useLocationReadiness';

type CheckState = 'done' | 'pending' | 'failed';

/** Lista de verificação visual: serviços → permissão → sinal GPS. */
export function ReadinessPanel({ step }: { step: ReadinessStep }) {
  const services: CheckState = step.kind === 'services-disabled' ? 'failed' : step.kind === 'checking' ? 'pending' : 'done';
  const permission: CheckState =
    step.kind === 'permission-denied' || step.kind === 'permission-needed'
      ? 'failed'
      : step.kind === 'acquiring-signal' || step.kind === 'ready'
        ? 'done'
        : 'pending';
  const signal: CheckState = step.kind === 'ready' ? 'done' : 'pending';

  const signalDetail =
    step.kind === 'acquiring-signal' || step.kind === 'ready'
      ? step.accuracyMeters !== null
        ? `Precisão atual: ±${Math.round(step.accuracyMeters)} m (ideal: até ${TRACKING.readyAccuracyMeters} m)`
        : 'Procurando satélites...'
      : 'Aguardando as etapas anteriores';

  return (
    <Card style={styles.card}>
      <CheckRow state={services} title="Serviços de localização" detail="Precisam estar ligados no iPhone" />
      <CheckRow state={permission} title="Permissão do PACE" detail="Acesso à localização enquanto o app estiver em uso" />
      <CheckRow state={signal} title="Sinal GPS" detail={signalDetail} />
    </Card>
  );
}

const ICONS: Record<Exclude<CheckState, 'pending'>, { name: ComponentProps<typeof Ionicons>['name']; color: string }> = {
  done: { name: 'checkmark-circle', color: colors.success },
  failed: { name: 'close-circle', color: colors.danger },
};

function CheckRow({ state, title, detail }: { state: CheckState; title: string; detail: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.icon}>
        {state === 'pending' ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Ionicons name={ICONS[state].name} size={26} color={ICONS[state].color} />
        )}
      </View>
      <View style={styles.text}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          {detail}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    width: 28,
    alignItems: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
