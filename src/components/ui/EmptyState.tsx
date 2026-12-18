import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';
import { AppText } from './AppText';
import { Card } from './Card';

type EmptyStateProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  message: string;
};

/**
 * Mensagem amigável quando ainda não há dados.
 * Preferimos isso a mostrar números inventados.
 */
export function EmptyState({ icon, title, message }: EmptyStateProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={26} color={colors.primaryDark} />
      </View>
      <AppText variant="subheading" align="center">
        {title}
      </AppText>
      <AppText variant="body" color={colors.textSecondary} align="center">
        {message}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xxl,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
});
