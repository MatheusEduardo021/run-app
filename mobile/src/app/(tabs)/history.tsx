import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActivityListItem } from '@/components/cards/ActivityListItem';
import { AppText, EmptyState, ScreenHeader } from '@/components/ui';
import { useActivityList } from '@/features/history/useActivityList';
import { colors, spacing } from '@/theme';

/**
 * Histórico de todas as corridas salvas no aparelho.
 * Usamos FlatList (e não ScrollView) porque ela só desenha os itens
 * visíveis: continua rápida mesmo com centenas de corridas.
 */
export default function HistoryScreen() {
  const { data: activities = [], isLoading, error, reload } = useActivityList();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={activities}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        // Espaço para a barra de abas no fim da lista (veja Screen.tsx).
        contentInsetAdjustmentBehavior="automatic"
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshing={isLoading && activities.length > 0}
        onRefresh={reload}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title="Histórico" large />
            {activities.length > 0 ? (
              <AppText variant="caption" color={colors.textSecondary} align="center">
                {activities.length === 1 ? '1 corrida registrada' : `${activities.length} corridas registradas`}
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
    marginBottom: spacing.lg,
    gap: spacing.xs,
  },
  separator: {
    height: spacing.sm,
  },
});
