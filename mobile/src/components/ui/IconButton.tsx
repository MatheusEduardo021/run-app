import { StyleSheet } from 'react-native';

import { colors, shadows } from '@/theme';
import { PressableScale } from './PressableScale';
import { AppIcon, type IconName } from './icon';

type IconButtonProps = {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  disabled?: boolean;
};

/** Botão redondo branco só com ícone (ex.: voltar, editar). */
export function IconButton({ icon, onPress, accessibilityLabel, size = 48, disabled = false }: IconButtonProps) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={[styles.base, { width: size, height: size, borderRadius: size / 2, opacity: disabled ? 0.4 : 1 }]}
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
