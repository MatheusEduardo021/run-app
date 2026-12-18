import { useState, type ReactNode } from 'react';
import { Animated, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Quanto o elemento "afunda" ao ser tocado (1 = nada). */
  pressedScale?: number;
};

/**
 * Área tocável com uma animação suave de "afundar" ao pressionar.
 * Usa a API `Animated`, que já vem no React Native (sem biblioteca extra).
 */
export function PressableScale({ children, style, pressedScale = 0.96, ...rest }: PressableScaleProps) {
  // useState com função cria o Animated.Value uma única vez.
  const [scale] = useState(() => new Animated.Value(1));

  const animateTo = (value: number) =>
    Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 40, bounciness: 6 }).start();

  return (
    <Pressable onPressIn={() => animateTo(pressedScale)} onPressOut={() => animateTo(1)} {...rest}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
