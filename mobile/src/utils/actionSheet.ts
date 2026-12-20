import { Alert } from '@/utils/alert';

export type ActionSheetOption = {
  label: string;
  onPress: () => void;
  destructive?: boolean;
};

/**
 * Menu de opções. Fora do iPhone vira um alerta simples com botões.
 * No iPhone, `actionSheet.ios.ts` mostra a folha de ações nativa da Apple.
 */
export function showActionSheet(title: string, options: ActionSheetOption[]) {
  Alert.alert(title, undefined, [
    ...options.map((option) => ({
      text: option.label,
      style: option.destructive ? ('destructive' as const) : ('default' as const),
      onPress: option.onPress,
    })),
    { text: 'Cancelar', style: 'cancel' as const },
  ]);
}
