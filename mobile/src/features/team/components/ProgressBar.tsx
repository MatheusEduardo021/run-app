import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '@/theme';

type ProgressBarProps = {
  /** 0 a 1. */
  ratio: number;
  height?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

/** Barra de progresso horizontal simples. */
export function ProgressBar({ ratio, height = 10, color = colors.primary, style }: ProgressBarProps) {
  const percent = Math.round(Math.max(0, Math.min(1, ratio)) * 100);
  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2 }, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
    >
      <View style={[styles.fill, { width: `${percent}%`, backgroundColor: color, borderRadius: height / 2 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: colors.primaryLight,
    overflow: 'hidden',
    borderRadius: radius.pill,
  },
  fill: {
    height: '100%',
  },
});
