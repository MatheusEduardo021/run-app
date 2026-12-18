import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Feedback tátil (a "vibração" leve do Taptic Engine do iPhone).
 * As Human Interface Guidelines pedem uso moderado: só em toques que
 * confirmam uma ação. Fora do iPhone não faz nada.
 */
export function tapFeedback() {
  if (Platform.OS === 'ios') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

/** Feedback de "mudou a seleção" (ex.: trocar de dia, de aba, de período). */
export function selectionFeedback() {
  if (Platform.OS === 'ios') void Haptics.selectionAsync();
}

