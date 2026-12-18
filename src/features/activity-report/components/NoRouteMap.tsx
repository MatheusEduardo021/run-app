import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui';
import { colors, spacing } from '@/theme';

/**
 * Exibido quando a corrida não tem pontos GPS suficientes para uma linha.
 * Melhor avisar com honestidade do que desenhar um percurso falso.
 */
export function NoRouteMap({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.container, style]}>
      <Ionicons name="map-outline" size={32} color={colors.primaryDark} />
      <AppText variant="bodyStrong" align="center">
        Percurso indisponível
      </AppText>
      <AppText variant="caption" color={colors.textSecondary} align="center">
        Poucos pontos GPS confiáveis foram registrados nesta corrida.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.xl,
  },
});
