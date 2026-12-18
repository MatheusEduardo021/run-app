import { ActionSheetIOS } from 'react-native';

import type { ActionSheetOption } from './actionSheet';

export type { ActionSheetOption } from './actionSheet';

/**
 * Folha de ações NATIVA do iOS (aquela que sobe de baixo, com "Cancelar"
 * separado), como recomendam as Human Interface Guidelines para escolher
 * entre poucas ações. Opções destrutivas aparecem em vermelho.
 */
export function showActionSheet(title: string, options: ActionSheetOption[]) {
  const destructiveButtonIndex = options
    .map((option, index) => (option.destructive ? index : -1))
    .filter((index) => index >= 0);

  ActionSheetIOS.showActionSheetWithOptions(
    {
      title,
      options: [...options.map((option) => option.label), 'Cancelar'],
      cancelButtonIndex: options.length,
      destructiveButtonIndex,
      userInterfaceStyle: 'dark',
    },
    (buttonIndex) => options[buttonIndex]?.onPress(),
  );
}
