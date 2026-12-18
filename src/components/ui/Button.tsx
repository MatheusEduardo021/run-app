import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type IconName = ComponentProps<typeof Ionicons>['name'];
type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

const variantColors: Record<ButtonVariant, { background: string; text: string }> = {
  primary: { background: colors.primary, text: colors.textOnPrimary },
  secondary: { background: colors.primarySoft, text: colors.primaryDark },
  danger: { background: colors.danger, text: colors.textOnDark },
  ghost: { background: 'transparent', text: colors.primaryDark },
};

/** Botão padrão do app, em formato de pílula, com variantes de cor. */
export function Button({ label, onPress, variant = 'primary', icon, disabled, loading, style }: ButtonProps) {
  const palette = variantColors[variant];
  const isInactive = disabled || loading;

  return (
    <PressableScale
      onPress={onPress}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.base, { backgroundColor: palette.background, opacity: isInactive ? 0.55 : 1 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <View style={styles.content}>
          {icon ? <Ionicons name={icon} size={18} color={palette.text} /> : null}
          <AppText variant="bodyStrong" color={palette.text}>
            {label}
          </AppText>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
