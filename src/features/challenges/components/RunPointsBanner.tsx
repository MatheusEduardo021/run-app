import { StyleSheet, View } from 'react-native';

import { AppIcon, AppText, Card } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { runPoints } from '../challengeRules';

/** No resumo: quantos pontos a corrida rendeu (detalhes na aba Desafios). */
export function RunPointsBanner({ run }: { run: { distanceMeters: number } }) {
  return (
    <Card style={styles.card}>
      <View style={styles.icon}>
        <AppIcon name="trophy" size={18} color={colors.textOnPrimary} />
      </View>
      <View style={styles.flex}>
        <AppText variant="subheading">+{runPoints(run)} pontos</AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          Veja suas missões e conquistas na aba Desafios.
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  flex: {
    flex: 1,
  },
});
