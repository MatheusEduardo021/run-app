import type { ViewStyle } from 'react-native';

/** Sombras suaves usadas nos cartões e no botão GO!. */
export const shadows = {
  card: {
    shadowColor: '#0B3B1E',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  floating: {
    shadowColor: '#0B3B1E',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
} as const satisfies Record<string, ViewStyle>;
