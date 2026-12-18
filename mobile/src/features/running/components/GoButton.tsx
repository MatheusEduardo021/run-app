import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { AppText, PressableScale } from '@/components/ui';
import { colors } from '@/theme';

const SIZE = 148;

/**
 * O botão principal do app. Um anel "pulsa" ao redor dele para chamar atenção,
 * e o iPhone vibra levemente ao tocar (feedback tátil).
 */
export function GoButton({ onPress }: { onPress: () => void }) {
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1800, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    );
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  const handlePress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  const ringStyle = {
    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }],
  };

  return (
    <View style={styles.wrapper}>
      <Animated.View style={[styles.ring, ringStyle]} />
      {/* Anel fino e brilhante em volta do botão. */}
      <View style={styles.halo} />
      <PressableScale
        onPress={handlePress}
        pressedScale={0.93}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Iniciar nova corrida"
      >
        <AppText variant="display" color={colors.textOnAccent} style={styles.label}>
          GO!
        </AppText>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    height: SIZE * 1.4,
  },
  ring: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.accent,
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.55,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  halo: {
    position: 'absolute',
    width: SIZE + 18,
    height: SIZE + 18,
    borderRadius: (SIZE + 18) / 2,
    borderWidth: 1.5,
    borderColor: colors.primaryMuted,
    backgroundColor: colors.backgroundScrim,
  },
  label: {
    letterSpacing: 1,
  },
});
