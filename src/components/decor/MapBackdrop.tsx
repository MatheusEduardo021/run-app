import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme';

/**
 * Ilustração decorativa de um "mapa de cidade" no tema verde-escuro,
 * usada atrás do botão GO!. É um desenho vetorial ORIGINAL (não é um mapa
 * real nem usa GPS): ruas, um rio, uma rotatória e um percurso brilhante
 * com dois marcadores, só para dar o clima de "corrida pela cidade".
 *
 * Em SVG ele fica nítido em qualquer tela e não pesa como uma imagem.
 * As bordas se dissolvem no fundo com gradientes, sem "corte" visível.
 */

/** Ruas finas (quarteirões). Coordenadas no espaço 400 x 420 do viewBox. */
const STREETS = [
  'M-10 40 L120 70 L250 52 L410 90',
  'M-10 120 L90 132 L210 150 L330 128 L410 140',
  'M-10 214 L70 205 L160 232 L300 214 L410 236',
  'M-10 300 L110 290 L230 312 L410 296',
  'M-10 380 L140 362 L260 390 L410 370',
  'M40 -10 L52 110 L36 230 L60 430',
  'M130 -10 L118 120 L150 260 L132 430',
  'M222 -10 L236 100 L214 220 L240 430',
  'M318 -10 L300 130 L326 250 L308 430',
  'M380 -10 L392 160 L372 430',
  'M60 150 L150 70',
  'M236 240 L320 330',
  'M150 260 L90 340',
  'M300 130 L380 60',
];

/** Avenidas (mais largas). */
const AVENUES = ['M-10 172 C80 160 160 196 250 180 S360 160 410 176', 'M180 -10 C170 90 196 170 176 260 S150 360 170 430'];

/** Rio que corta o mapa. */
const RIVER = 'M-20 70 C40 60 70 120 60 170 C50 230 110 250 120 300 C130 350 90 390 100 440';

/** Percurso de exemplo (decorativo) que passa por trás do GO!. */
const ROUTE = 'M40 330 C80 320 100 300 140 290 C190 278 210 250 236 236 C270 216 300 196 330 170 C350 152 360 140 368 120';

function Pin({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M0 0 C-8 -10 -12 -16 -12 -22 A12 12 0 1 1 12 -22 C12 -16 8 -10 0 0 Z" fill={colors.primaryMuted} />
      <Circle cx={0} cy={-22} r={4.5} fill={colors.background} />
    </G>
  );
}

export function MapBackdrop({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 420" preserveAspectRatio="xMidYMid slice">
        <Defs>
          {/* Escurece as bordas: o mapa "acende" no centro, atrás do GO!. */}
          <RadialGradient id="vignette" cx="50%" cy="50%" r="62%">
            <Stop offset="0.35" stopColor={colors.background} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
          </RadialGradient>
          <LinearGradient id="fadeY" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity={1} />
            <Stop offset="0.16" stopColor={colors.background} stopOpacity={0} />
            <Stop offset="0.84" stopColor={colors.background} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>

        <Path d={RIVER} stroke={colors.primarySoft} strokeWidth={26} strokeLinecap="round" fill="none" />
        <Path d={RIVER} stroke={colors.primaryLight} strokeWidth={1} strokeOpacity={0.6} fill="none" />

        <G stroke={colors.primaryLight} strokeWidth={1.4} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {STREETS.map((d) => (
            <Path key={d} d={d} />
          ))}
        </G>
        <G stroke={colors.primaryLight} strokeWidth={4} strokeOpacity={0.9} fill="none" strokeLinecap="round">
          {AVENUES.map((d) => (
            <Path key={d} d={d} />
          ))}
        </G>
        <Circle cx={326} cy={250} r={16} stroke={colors.primaryLight} strokeWidth={4} fill="none" />

        {/* Percurso com "brilho": uma linha larga e transparente sob uma fina. */}
        <Path d={ROUTE} stroke={colors.primary} strokeWidth={10} strokeOpacity={0.12} fill="none" strokeLinecap="round" />
        <Path d={ROUTE} stroke={colors.primary} strokeWidth={2.5} strokeOpacity={0.55} fill="none" strokeLinecap="round" />
        <Circle cx={40} cy={330} r={4} fill={colors.primaryMuted} />
        <Pin x={40} y={322} />
        <Pin x={368} y={114} />

        <Rect x={0} y={0} width={400} height={420} fill="url(#vignette)" />
        <Rect x={0} y={0} width={400} height={420} fill="url(#fadeY)" />
      </Svg>
    </View>
  );
}
