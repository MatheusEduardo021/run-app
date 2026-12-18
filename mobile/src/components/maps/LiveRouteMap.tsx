import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';

import { colors } from '@/theme';
import type { TrackPoint } from '@/types/activity';
import { splitRouteByRepeats } from '@/utils/route';
import { RouteMarker } from './RouteMarker';

type LiveRouteMapProps = {
  points: TrackPoint[];
  style?: StyleProp<ViewStyle>;
};

/** Zoom de "rua" usado durante a corrida (graus de latitude visíveis). */
const FOLLOW_DELTA = 0.004;

/**
 * Mapa usado DURANTE a corrida: mostra o ponto azul do usuário,
 * o percurso até agora e acompanha o deslocamento.
 */
export function LiveRouteMap({ points, style }: LiveRouteMapProps) {
  const mapRef = useRef<MapView>(null);
  const lines = useMemo(() => splitRouteByRepeats(points), [points]);
  const lastPoint = points[points.length - 1];
  const firstPoint = points[0];

  // A cada novo ponto aceito, a câmera se move suavemente até ele (zoom de rua).
  useEffect(() => {
    if (!lastPoint) return;
    mapRef.current?.animateToRegion(
      { latitude: lastPoint.latitude, longitude: lastPoint.longitude, latitudeDelta: FOLLOW_DELTA, longitudeDelta: FOLLOW_DELTA },
      600,
    );
  }, [lastPoint]);

  return (
    <View style={[styles.container, style]}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        userInterfaceStyle="dark"
        showsUserLocation
        followsUserLocation={points.length === 0}
        initialRegion={
          lastPoint
            ? { latitude: lastPoint.latitude, longitude: lastPoint.longitude, latitudeDelta: FOLLOW_DELTA, longitudeDelta: FOLLOW_DELTA }
            : undefined
        }
        showsCompass={false}
        showsPointsOfInterests={false}
        pitchEnabled={false}
      >
        {lines.map((line, index) =>
          line.coordinates.length >= 2 ? (
            <Polyline
              key={`live-${index}`}
              coordinates={line.coordinates}
              strokeColor={line.repeated ? colors.routeRepeat : colors.routeLine}
              strokeWidth={5}
              lineCap="round"
              lineJoin="round"
            />
          ) : null,
        )}
        {firstPoint ? <RouteMarker coordinate={firstPoint} kind="start" /> : null}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: colors.primarySoft,
  },
});
