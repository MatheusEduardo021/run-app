import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { AppText } from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { TrackPoint } from '@/types/activity';
import { splitIntoSegments, toCoordinates } from '@/utils/route';

type WebRoutePreviewProps = {
  points: TrackPoint[];
  style?: StyleProp<ViewStyle>;
};

const PADDING = 24;

/**
 * SOMENTE PARA A PRÉVIA WEB. O react-native-maps não funciona no navegador,
 * então aqui desenhamos o percurso real (os mesmos pontos GPS) sobre um fundo
 * liso, sem ruas. No iPhone o app usa o mapa da Apple normalmente.
 */
export function WebRoutePreview({ points, style }: WebRoutePreviewProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  const coordinates = toCoordinates(points);
  const latitudes = coordinates.map((c) => c.latitude);
  const longitudes = coordinates.map((c) => c.longitude);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLon = Math.min(...longitudes);
  const maxLon = Math.max(...longitudes);
  const span = Math.max(maxLat - minLat, maxLon - minLon, 1e-6);
  const drawable = Math.min(size.width, size.height) - PADDING * 2;

  // Converte latitude/longitude em pixels (projeção simples, suficiente para a prévia).
  const project = (latitude: number, longitude: number) => ({
    x: (size.width - drawable) / 2 + ((longitude - minLon) / span) * drawable,
    y: (size.height + drawable) / 2 - ((latitude - minLat) / span) * drawable,
  });

  const segments = splitIntoSegments(points);
  const start = coordinates[0] ? project(coordinates[0].latitude, coordinates[0].longitude) : null;
  const lastCoordinate = coordinates[coordinates.length - 1];
  const end = lastCoordinate && coordinates.length >= 2 ? project(lastCoordinate.latitude, lastCoordinate.longitude) : null;

  return (
    <View style={[styles.container, style]} onLayout={handleLayout}>
      {size.width > 0 && coordinates.length > 0 ? (
        <Svg width={size.width} height={size.height}>
          {segments.map((segment, index) => (
            <Polyline
              key={index}
              points={segment.map((c) => {
                const p = project(c.latitude, c.longitude);
                return `${p.x},${p.y}`;
              }).join(' ')}
              fill="none"
              stroke={colors.routeLine}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {start ? <Circle cx={start.x} cy={start.y} r={9} fill={colors.routeStart} stroke={colors.surface} strokeWidth={3} /> : null}
          {end ? <Circle cx={end.x} cy={end.y} r={9} fill={colors.routeEnd} stroke={colors.surface} strokeWidth={3} /> : null}
        </Svg>
      ) : null}
      <View style={styles.badge}>
        <Ionicons name="phone-portrait-outline" size={12} color={colors.textSecondary} />
        <AppText variant="caption" color={colors.textSecondary}>
          Prévia web: o mapa real aparece no iPhone
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: colors.primarySoft,
  },
  badge: {
    position: 'absolute',
    bottom: spacing.xs,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
});
