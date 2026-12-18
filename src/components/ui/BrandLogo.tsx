import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { APP_NAME } from '@/constants/app';
import { colors, radius, spacing } from '@/theme';

const FULL_LOGO = require('../../../assets/brand/run-logo.png');
const MARK_LOGO = require('../../../assets/brand/run-mark.png');

/** Proporção (largura ÷ altura) das imagens recortadas do logo. */
const FULL_RATIO = 1317 / 387;
const MARK_RATIO = 520 / 354;

type BrandLogoProps = {
  /** "full" = corredor + "Run!"; "mark" = só o corredor. */
  variant?: 'full' | 'mark';
  /** Altura da imagem do logo, em pontos. */
  height: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Logo do Run!. O texto do logo é branco e o fundo da imagem é transparente,
 * então ele sempre aparece sobre um "selo" verde-floresta para ficar legível.
 */
export function BrandLogo({ variant = 'full', height, style }: BrandLogoProps) {
  const ratio = variant === 'full' ? FULL_RATIO : MARK_RATIO;
  return (
    <View style={[styles.badge, { paddingHorizontal: height * 0.35, paddingVertical: height * 0.2 }, style]}>
      <Image
        source={variant === 'full' ? FULL_LOGO : MARK_LOGO}
        style={{ height, width: height * ratio }}
        resizeMode="contain"
        accessibilityLabel={`Logo ${APP_NAME}`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandDeep,
    borderRadius: radius.lg,
    gap: spacing.xs,
  },
});
