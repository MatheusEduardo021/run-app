import { useState, type ReactNode } from 'react';
import { Animated, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

/** Um Pressable que aceita estilos animados (como o "scale"). */
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Quanto o elemento "afunda" ao ser tocado (1 = nada). */
  pressedScale?: number;
};

/**
 * Área tocável com uma animação suave de "afundar" ao pressionar.
 * Usa a API `Animated`, que já vem no React Native (sem biblioteca extra).
 * O estilo vai no próprio elemento tocável, então `flex: 1` e larguras
 * funcionam como esperado dentro de linhas e grades.
 */
export function PressableScale({ children, style, pressedScale = 0.96, ...rest }: PressableScaleProps) {
  // useState com função cria o Animated.Value uma única vez.
  const [scale] = useState(() => new Animated.Value(1));

  const animateTo = (value: number) =>
    Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 40, bounciness: 6 }).start();

  return (
    <AnimatedPressable
      onPressIn={() => animateTo(pressedScale)}
      onPressOut={() => animateTo(1)}
      style={[style, { transform: [{ scale }] }]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
