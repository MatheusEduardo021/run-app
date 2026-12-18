import { Ionicons } from '@expo/vector-icons';

import { ICONS, type IconName } from './iconRegistry';

export type AppIconProps = {
  name: IconName;
  size?: number;
  color: string;
};

/**
 * Ícone do app na web/Android: usa Ionicons.
 * No iPhone o arquivo `AppIcon.ios.tsx` é usado no lugar deste
 * (o Metro escolhe o arquivo pela extensão da plataforma).
 */
export function AppIcon({ name, size = 20, color }: AppIconProps) {
  return <Ionicons name={ICONS[name].ionicon} size={size} color={color} />;
}
