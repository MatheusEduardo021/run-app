import { useCallback, useMemo, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';

import { colors } from '@/theme';
import type { TrackPoint } from '@/types/activity';
import { regionForCoordinates } from '@/utils/geo';
import { splitRouteByRepeats, toCoordinates } from '@/utils/route';
import { RouteMarker } from './RouteMarker';

type RouteMapProps = {
  points: TrackPoint[];
  style?: StyleProp<ViewStyle>;
  /** Mapa estático (sem arrastar/zoom), ideal para o cartão de imagem. */
  interactive?: boolean;
  /** Espaço (px) entre o percurso e as bordas do mapa. */
  edgePadding?: number;
  onReady?: () => void;
};

/**
 * Mapa com o percurso COMPLETO de uma corrida já finalizada.
 * Desenha só os pontos GPS realmente registrados (nada é inventado)
 * e ajusta o zoom automaticamente para mostrar o caminho inteiro.
 */
export function RouteMap({ points, style, interactive = false, edgePadding = 48, onReady }: RouteMapProps) {
  const mapRef = useRef<MapView>(null);
  const coordinates = useMemo(() => toCoordinates(points), [points]);
  const lines = useMemo(() => splitRouteByRepeats(points), [points]);
  const initialRegion = useMemo(() => regionForCoordinates(coordinates) ?? undefined, [coordinates]);

  const start = coordinates[0];
  const end = coordinates[coordinates.length - 1];

  const handleMapReady = useCallback(() => {
    if (coordinates.length >= 2) {
      mapRef.current?.fitToCoordinates(coordinates, {
        edgePadding: { top: edgePadding, right: edgePadding, bottom: edgePadding, left: edgePadding },
        animated: false,
      });
    }
    onReady?.();
  }, [coordinates, edgePadding, onReady]);

  return (
    <View style={[styles.container, style]}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        userInterfaceStyle="dark"
        initialRegion={initialRegion}
        onMapReady={handleMapReady}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        rotateEnabled={false}
        pitchEnabled={false}
        showsCompass={false}
        showsPointsOfInterests={false}
      >
        {lines.map((line, index) =>
          line.coordinates.length >= 2 ? (
            <Polyline
              key={`segment-${index}`}
              coordinates={line.coordinates}
              strokeColor={line.repeated ? colors.routeRepeat : colors.routeLine}
              strokeWidth={5}
              lineCap="round"
              lineJoin="round"
            />
          ) : null,
        )}
        {start ? <RouteMarker coordinate={start} kind="start" /> : null}
        {end && coordinates.length >= 2 ? <RouteMarker coordinate={end} kind="end" /> : null}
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
