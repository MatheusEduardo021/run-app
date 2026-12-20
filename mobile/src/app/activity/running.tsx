import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LiveRouteMap } from '@/components/maps/LiveRouteMap';
import { AppText } from '@/components/ui';
import { handleRunSavedForGoal } from '@/features/goals/goalNotifications';
import { useProfile } from '@/features/profile/ProfileProvider';
import { ACTIVITY_KINDS, parseActivityKind } from '@/features/running/activityKind';
import { LiveMetricsPanel } from '@/features/running/components/LiveMetricsPanel';
import { RunControls } from '@/features/running/components/RunControls';
import { useRunLiveActivity } from '@/features/running/liveActivity/useRunLiveActivity';
import { useActivityTracker } from '@/features/running/useActivityTracker';
import { colors, radius, shadows, spacing } from '@/theme';
import { Alert } from '@/utils/alert';

/**
 * Tela da corrida em andamento.
 * `useKeepAwake` mantém a tela acesa enquanto o app está na frente; se você travar
 * a tela, o GPS continua gravando em segundo plano.
 */
export default function RunningScreen() {
  useKeepAwake();
  const db = useSQLiteContext();
  const { profile } = useProfile();
  const kind = parseActivityKind(useLocalSearchParams<{ kind?: string }>().kind);
  const tracker = useActivityTracker(profile?.weightKg ?? null, kind);
  const [isFinishing, setIsFinishing] = useState(false);
  const isPaused = tracker.state.status === 'paused';
  // Tempo e km na tela de bloqueio (Live Activity no iPhone).
  useRunLiveActivity({
    kind,
    isPaused,
    distanceMeters: tracker.metrics.distanceMeters,
    activeDurationMs: tracker.metrics.durationMs,
  });

  const finish = async () => {
    setIsFinishing(true);
    try {
      const result = await tracker.finish();
      if (result.kind === 'saved') {
        // Avisos da meta semanal (se houver). Uma falha aqui nunca bloqueia o resumo.
        void handleRunSavedForGoal(db, result.activityId).catch((error: unknown) =>
          console.error('[Run] Falha ao atualizar avisos da meta', error),
        );
        router.replace({ pathname: '/activity/summary', params: { id: String(result.activityId) } });
        return;
      }
      Alert.alert(
        'Percurso muito curto',
        'Ainda não há pontos GPS suficientes para salvar esta corrida. Deseja continuar correndo ou descartar?',
        [
          { text: 'Continuar', style: 'cancel' },
          { text: 'Descartar', style: 'destructive', onPress: () => router.back() },
        ],
      );
    } catch (error) {
      console.error('[Run] Falha ao salvar a corrida', error);
      Alert.alert('Não foi possível salvar', 'Sua corrida continua em andamento. Tente finalizar novamente.');
    } finally {
      setIsFinishing(false);
    }
  };

  const confirmFinish = () => {
    Alert.alert('Finalizar corrida?', 'A corrida será salva e você verá o resumo do percurso.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Finalizar', style: 'destructive', onPress: () => void finish() },
    ]);
  };

  return (
    <View style={styles.container}>
      <LiveRouteMap points={tracker.state.points} style={styles.map} />

      <SafeAreaView edges={['top']} style={styles.statusArea} pointerEvents="none">
        <View style={[styles.statusPill, isPaused && styles.statusPaused]}>
          <View style={[styles.statusDot, { backgroundColor: isPaused ? colors.warning : colors.accentDark }]} />
          <AppText variant="label" color={colors.textPrimary}>
            {isPaused ? 'Pausado' : `Gravando ${ACTIVITY_KINDS[kind].label.toLowerCase()}`}
          </AppText>
          {tracker.state.lastAccuracy !== null ? (
            <AppText variant="caption" color={colors.textSecondary}>
              GPS ±{Math.round(tracker.state.lastAccuracy)} m
            </AppText>
          ) : null}
        </View>
      </SafeAreaView>

      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        {tracker.gpsError ? (
          <AppText variant="caption" color={colors.danger} align="center">
            {tracker.gpsError}
          </AppText>
        ) : null}
        <LiveMetricsPanel metrics={tracker.metrics} currentSpeedKmh={tracker.currentSpeedKmh} />
        <RunControls
          status={tracker.state.status}
          isFinishing={isFinishing}
          onPause={tracker.pause}
          onResume={tracker.resume}
          onFinish={confirmFinish}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  map: {
    flex: 1,
  },
  statusArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginTop: spacing.xs,
    ...shadows.card,
  },
  statusPaused: {
    backgroundColor: colors.primarySoft,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.md,
    marginTop: -radius.xl,
    ...shadows.floating,
  },
});
