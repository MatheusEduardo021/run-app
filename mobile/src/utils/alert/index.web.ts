import type { AlertButton } from 'react-native';

/**
 * Versão web do Alert: o React Native Web não implementa Alert.alert (não faz nada).
 * Mapeia para window.alert / window.confirm:
 * - sem botões ou com um só: window.alert e depois o botão;
 * - com "cancelar" + uma ação: OK executa a ação, Cancelar executa o "cancel";
 * - com várias ações (menu): window.prompt com as opções numeradas.
 */
function alert(title: string, message?: string, buttons?: AlertButton[]) {
  const text = message ? `${title}\n\n${message}` : title;
  const actions = (buttons ?? []).filter((button) => button.style !== 'cancel');
  const cancel = (buttons ?? []).find((button) => button.style === 'cancel');

  if (!buttons || buttons.length <= 1) {
    window.alert(text);
    buttons?.[0]?.onPress?.();
    return;
  }
  if (actions.length > 1) {
    const menu = actions.map((button, index) => `${index + 1}. ${button.text ?? ''}`).join('\n');
    const answer = window.prompt(`${text}\n\n${menu}\n\nDigite o número da opção:`);
    const chosen = answer ? actions[Number(answer.trim()) - 1] : undefined;
    if (chosen) chosen.onPress?.();
    else cancel?.onPress?.();
    return;
  }
  if (window.confirm(text)) actions[0]?.onPress?.();
  else cancel?.onPress?.();
}

export const Alert = { alert };
