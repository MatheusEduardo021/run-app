import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { AppText, PressableScale } from '@/components/ui';
import { colors, shadows } from '@/theme';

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
    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }],
  };

  return (
    <View style={styles.wrapper}>
      <Animated.View style={[styles.ring, ringStyle]} />
      <PressableScale
        onPress={handlePress}
        pressedScale={0.93}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Iniciar nova corrida"
      >
        <AppText variant="display" color={colors.textOnPrimary} style={styles.label}>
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
    backgroundColor: colors.primaryLight,
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 6,
    borderColor: colors.primarySoft,
    ...shadows.floating,
  },
  label: {
    letterSpacing: 1,
  },
});
