import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText, Button, EmptyState, Screen, ScreenHeader } from '@/components/ui';
import { useActivityDetail } from '@/features/history/useActivityDetail';
import { colors, spacing } from '@/theme';
import type { ActivityDetail } from '@/types/activity';
import { useRouteImage } from '../useRouteImage';
import { ActivityStatsGrid } from './ActivityStatsGrid';
import { RouteShareCard } from './RouteShareCard';

type ActivityReportViewProps = {
  activityId: number;
  /** Texto fixo, ou calculado a partir da atividade (ex.: "Pedalada concluída!"). */
  title: string | ((activity: ActivityDetail | null) => string);
  showBack: boolean;
  /** Botões extras no final (ex.: CONCLUÍDO no resumo, Excluir no histórico). */
  renderFooter?: (activity: ActivityDetail) => ReactNode;
  /** Conteúdo extra logo abaixo do cartão (ex.: resultado da meta no resumo). */
  renderExtra?: (activity: ActivityDetail) => ReactNode;
};

/**
 * Relatório completo de uma corrida: cartão com mapa (que vira PNG),
 * todas as estatísticas e os botões SALVAR IMAGEM e COMPARTILHAR.
 * Usado tanto no resumo pós-corrida quanto nos detalhes do histórico.
 */
export function ActivityReportView({ activityId, title, showBack, renderFooter, renderExtra }: ActivityReportViewProps) {
  const { data: activity, isLoading, error } = useActivityDetail(activityId);
  const { cardRef, busyAction, saveImage, share } = useRouteImage();

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={typeof title === 'function' ? title(activity ?? null) : title} showBack={showBack} />

      {isLoading && !activity ? (
        <ActivityIndicator color={colors.primaryDark} style={styles.loading} />
      ) : error || !activity ? (
        <EmptyState
          icon="alert"
          title="Atividade não encontrada"
          message="Não foi possível carregar os dados desta atividade."
        />
      ) : (
        <>
          <RouteShareCard ref={cardRef} activity={activity} />

          <View style={styles.actions}>
            <Button
              label="SALVAR IMAGEM"
              icon="save"
              variant="secondary"
              onPress={() => void saveImage()}
              loading={busyAction === 'save'}
              disabled={busyAction !== null}
              style={styles.action}
            />
            <Button
              label="COMPARTILHAR"
              icon="share"
              onPress={() => void share()}
              loading={busyAction === 'share'}
              disabled={busyAction !== null}
              style={styles.action}
            />
          </View>

          {renderExtra?.(activity)}

          <ActivityStatsGrid activity={activity} />

          {activity.points.length < 2 ? (
            <AppText variant="caption" color={colors.textSecondary} align="center">
              Esta corrida tem poucos pontos GPS, por isso o percurso não pôde ser desenhado.
            </AppText>
          ) : null}

          {renderFooter?.(activity)}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: {
    marginTop: spacing.xxxl,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
    paddingHorizontal: spacing.sm,
  },
});
