import { StyleSheet } from 'react-native';

import { colors, shadows } from '@/theme';
import { PressableScale } from './PressableScale';
import { AppIcon, type IconName } from './icon';

type IconButtonProps = {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
};

/** Botão redondo branco só com ícone (ex.: voltar, editar). */
export function IconButton({ icon, onPress, accessibilityLabel, size = 48 }: IconButtonProps) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.base, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <AppIcon name={icon} size={size * 0.42} color={colors.textPrimary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
});
