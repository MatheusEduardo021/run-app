import { router } from 'expo-router';
import { useMemo } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActivityListItem } from '@/components/cards/ActivityListItem';
import { AppText, EmptyState, ScreenHeader } from '@/components/ui';
import { useActivityList } from '@/features/history/useActivityList';
import { groupByWeek, type WeekGroup } from '@/features/history/weeks';
import { useToday } from '@/hooks/useToday';
import { colors, spacing } from '@/theme';
import { formatDistanceKm, formatDurationShort } from '@/utils/format';

const countLabel = (count: number) => (count === 1 ? '1 atividade' : `${count} atividades`);

/** Cabeçalho de cada semana: nome da semana e os totais dela. */
function WeekHeader({ week }: { week: WeekGroup }) {
  return (
    <View style={styles.weekHeader}>
      <AppText variant="subheading">{week.title}</AppText>
      <AppText variant="caption" color={colors.textSecondary}>
        {countLabel(week.totals.activityCount)} · {formatDistanceKm(week.totals.distanceMeters)} km ·{' '}
        {formatDurationShort(week.totals.durationMs)}
      </AppText>
    </View>
  );
}

/**
 * Histórico de todas as atividades salvas no aparelho, separadas por semana
 * (domingo a sábado), cada uma com o total de km, atividades e tempo.
 * SectionList só desenha os itens visíveis: continua rápida com centenas de corridas.
 */
export default function HistoryScreen() {
  const now = useToday();
  const { data: activities = [], isLoading, error, reload } = useActivityList();
  const weeks = useMemo(() => groupByWeek(activities, now), [activities, now]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <SectionList
        sections={weeks}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        // Espaço para a barra de abas no fim da lista (veja Screen.tsx).
        contentInsetAdjustmentBehavior="automatic"
        stickySectionHeadersEnabled={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshing={isLoading && activities.length > 0}
        onRefresh={reload}
        renderSectionHeader={({ section }) => <WeekHeader week={section} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title="Histórico" large />
            {activities.length > 0 ? (
              <AppText variant="caption" color={colors.textSecondary} align="center">
                {activities.length === 1 ? '1 atividade registrada' : `${activities.length} atividades registradas`}
              </AppText>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          isLoading ? undefined : error ? (
            <EmptyState icon="alert" title="Erro ao carregar" message="Puxe para baixo para tentar de novo." />
          ) : (
            <EmptyState
              icon="time"
              title="Seu histórico está vazio"
              message="As corridas finalizadas aparecem aqui, mesmo depois de fechar o app."
            />
          )
        }
        renderItem={({ item }) => (
          <ActivityListItem
            activity={item}
            onPress={() => router.push({ pathname: '/history/[id]', params: { id: String(item.id) } })}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  header: {
    marginBottom: spacing.xs,
    gap: spacing.xs,
  },
  weekHeader: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    gap: 2,
    backgroundColor: colors.background,
  },
  separator: {
    height: spacing.sm,
  },
});
