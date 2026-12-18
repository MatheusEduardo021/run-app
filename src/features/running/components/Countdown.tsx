import * as Haptics from 'expo-haptics';
import { useEffect, useEffectEvent, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { AppText } from '@/components/ui';
import { TRACKING } from '@/constants/tracking';
import { colors } from '@/theme';

/** Contagem regressiva 3‑2‑1 em tela cheia; chama onFinish ao chegar a zero. */
export function Countdown({ onFinish }: { onFinish: () => void }) {
  const [value, setValue] = useState<number>(TRACKING.countdownSeconds);
  const [scale] = useState(() => new Animated.Value(0.6));
  // useEffectEvent: chama sempre a versão mais recente de onFinish
  // sem precisar colocá-la nas dependências do efeito.
  const finish = useEffectEvent(() => onFinish());

  useEffect(() => {
    if (value === 0) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      finish();
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scale.setValue(0.6);
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, bounciness: 10 }).start();
    const timer = setTimeout(() => setValue((current) => current - 1), 1000);
    return () => clearTimeout(timer);
  }, [value, scale]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.overlay]}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <AppText variant="display" color={colors.textOnPrimary} style={styles.number}>
          {value > 0 ? value : 'GO!'}
        </AppText>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: {
    fontSize: 120,
  },
});
