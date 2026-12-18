import { Text, type TextProps } from 'react-native';

import { colors, typography, type TypographyVariant } from '@/theme';

type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
};

/**
 * Texto padrão do app. Em vez de repetir fontSize/fontWeight em toda tela,
 * escolhemos uma "variante" do tema: <AppText variant="title">Olá</AppText>
 */
export function AppText({
  variant = 'body',
  color = colors.textPrimary,
  align,
  style,
  ...rest
}: AppTextProps) {
  return <Text style={[typography[variant], { color, textAlign: align }, style]} {...rest} />;
}
