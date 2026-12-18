import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme';

/**
 * Ilustração decorativa de um "mapa de cidade" no tema verde-escuro,
 * usada atrás do botão GO!. É um desenho vetorial ORIGINAL (não é um mapa
 * real nem usa GPS): ruas, um rio, uma rotatória e um percurso brilhante
 * ligando dois marcadores, passando pelo GO!.
 *
 * As ruas são geradas por uma fórmula fixa (sempre o mesmo desenho), o que
 * evita centenas de linhas de coordenadas escritas à mão.
 * Coordenadas no espaço 400 x 400 do viewBox; o centro (200, 200) fica atrás do GO!.
 */

const W = 400;
const H = 400;

/** Gerador pseudoaleatório com "semente": dá sempre a mesma sequência. */
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

/** Malha de ruas levemente tortas (horizontais, verticais e algumas diagonais). */
function buildStreets(): { minor: string[]; major: string[] } {
  const random = seeded(42);
  const wobble = (amount: number) => (random() - 0.5) * amount;
  const minor: string[] = [];
  const major: string[] = [];

  for (let y = 18; y < H; y += 34) {
    const points = [-10, 90, 190, 290, 410].map((x) => `${x} ${Math.round(y + wobble(26))}`);
    (Math.round(y / 34) % 4 === 1 ? major : minor).push(`M${points.join(' L')}`);
  }
  for (let x = 14; x < W; x += 40) {
    const points = [-10, 100, 200, 300, 410].map((y) => `${Math.round(x + wobble(30))} ${y}`);
    (Math.round(x / 40) % 4 === 2 ? major : minor).push(`M${points.join(' L')}`);
  }
  for (let i = 0; i < 9; i += 1) {
    const x = random() * W;
    const y = random() * H;
    const length = 40 + random() * 60;
    const angle = random() * Math.PI;
    minor.push(
      `M${Math.round(x)} ${Math.round(y)} L${Math.round(x + Math.cos(angle) * length)} ${Math.round(y + Math.sin(angle) * length)}`,
    );
  }
  return { minor, major };
}

const STREETS = buildStreets();

/** Rio que desce pelo canto superior esquerdo. */
const RIVER = 'M30 -20 C40 40 70 70 110 80 C150 90 160 130 130 160 C100 190 40 190 -20 210';

/** Percurso decorativo: do marcador de baixo, passa pelo GO!, até o de cima. */
const ROUTE_IN = 'M30 300 C60 280 90 262 130 258 C160 255 180 232 200 200';
const ROUTE_OUT = 'M200 200 C230 186 270 178 300 160 C330 142 350 118 362 84';

function Pin({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M0 0 C-7 -9 -11 -15 -11 -21 A11 11 0 1 1 11 -21 C11 -15 7 -9 0 0 Z" fill={colors.primaryMuted} />
      <Circle cx={0} cy={-21} r={4} fill={colors.background} />
    </G>
  );
}

function GlowPath({ d }: { d: string }) {
  return (
    <G fill="none" strokeLinecap="round">
      <Path d={d} stroke={colors.primary} strokeWidth={12} strokeOpacity={0.1} />
      <Path d={d} stroke={colors.primary} strokeWidth={6} strokeOpacity={0.18} />
      <Path d={d} stroke={colors.primary} strokeWidth={2.2} strokeOpacity={0.75} />
    </G>
  );
}

export function MapBackdrop({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">

        <Rect x={0} y={0} width={W} height={H} fill={colors.mapGround} />

        <Path d={RIVER} stroke={colors.mapWater} strokeWidth={22} strokeLinecap="round" fill="none" />

        <G stroke={colors.mapStreet} strokeWidth={1.1} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {STREETS.minor.map((d) => (
            <Path key={d} d={d} />
          ))}
        </G>
        <G stroke={colors.mapAvenue} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {STREETS.major.map((d) => (
            <Path key={d} d={d} />
          ))}
        </G>
        <Circle cx={330} cy={300} r={15} stroke={colors.mapAvenue} strokeWidth={3} fill="none" />

        <GlowPath d={ROUTE_IN} />
        <GlowPath d={ROUTE_OUT} />
        <Circle cx={30} cy={300} r={3.5} fill={colors.primary} />
        <Circle cx={362} cy={84} r={3.5} fill={colors.primary} />
        <Pin x={30} y={292} />
        <Pin x={362} y={76} />

      </Svg>
      {/*
        Esfumado das bordas num SVG separado e "esticado" (preserveAspectRatio
        none): assim o degradê sempre cobre a borda real da área, mesmo quando
        o desenho do mapa é recortado para preencher a tela.
      */}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 1 1" preserveAspectRatio="none">
        <Defs>
          {/* Bordas escurecem: o mapa "acende" no centro, atrás do GO!. */}
          <RadialGradient id="vignette" cx="50%" cy="50%" r="75%">
            <Stop offset="0.45" stopColor={colors.background} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={0.9} />
          </RadialGradient>
          <LinearGradient id="fadeY" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity={1} />
            <Stop offset="0.14" stopColor={colors.background} stopOpacity={0} />
            <Stop offset="0.84" stopColor={colors.background} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={1} height={1} fill="url(#vignette)" />
        <Rect x={0} y={0} width={1} height={1} fill="url(#fadeY)" />
      </Svg>
    </View>
  );
}
