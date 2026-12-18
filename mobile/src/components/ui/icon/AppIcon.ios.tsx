import { Ionicons } from '@expo/vector-icons';
import { SymbolView } from 'expo-symbols';

import type { AppIconProps } from './AppIcon';
import { ICONS } from './iconRegistry';

/**
 * Ícone do app no iPhone: SF Symbols nativos (os mesmos ícones dos apps da
 * Apple), seguindo as Human Interface Guidelines. Eles acompanham o peso da
 * fonte do sistema e ficam nítidos em qualquer tamanho.
 * Se algum símbolo não existir na versão do iOS, cai para o Ionicons.
 */
export function AppIcon({ name, size = 20, color }: AppIconProps) {
  const icon = ICONS[name];
  return (
    <SymbolView
      name={icon.sf}
      size={size}
      tintColor={color}
      weight="semibold"
      fallback={<Ionicons name={icon.ionicon} size={size} color={color} />}
    />
  );
}
