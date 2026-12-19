import { Camera, GeoJSONSource, Layer, Map, NativeUserLocation, type CameraRef } from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme';
import type { TrackPoint } from '@/types/activity';
import { splitRouteByRepeats } from '@/utils/route';
import { MAP_STYLE_URL, ROUTE_LINE_LAYOUT, ROUTE_LINE_PAINT, routeGeoJSON, toLngLat } from './mapLibreRoute';
import { RouteMarker } from './RouteMarker';

type LiveRouteMapProps = {
  points: TrackPoint[];
  style?: StyleProp<ViewStyle>;
};

/** Zoom de "rua" durante a atividade. */
const FOLLOW_ZOOM = 16;

/**
 * Mapa DURANTE a atividade (versão Android, OpenStreetMap): ponto do usuário,
 * percurso até agora e câmera acompanhando. Mesmas props de `LiveRouteMap.tsx`.
 */
export function LiveRouteMap({ points, style }: LiveRouteMapProps) {
  const cameraRef = useRef<CameraRef>(null);
  const route = useMemo(() => routeGeoJSON(splitRouteByRepeats(points)), [points]);
  const lastPoint = points[points.length - 1];
  const firstPoint = points[0];

  // A cada novo ponto aceito, a câmera vai suavemente até ele.
  useEffect(() => {
    if (!lastPoint) return;
    cameraRef.current?.easeTo({ center: toLngLat(lastPoint), zoom: FOLLOW_ZOOM, duration: 600 });
  }, [lastPoint]);

  return (
    <View style={[styles.container, style]}>
      <Map style={StyleSheet.absoluteFill} mapStyle={MAP_STYLE_URL} compass={false} logo={false} touchPitch={false}>
        <Camera
          ref={cameraRef}
          initialViewState={{ zoom: FOLLOW_ZOOM, ...(lastPoint ? { center: toLngLat(lastPoint) } : {}) }}
          // Antes do primeiro ponto, a câmera segue a posição do aparelho.
          trackUserLocation={points.length === 0 ? 'default' : undefined}
        />
        <NativeUserLocation />
        <GeoJSONSource id="live-route" data={route}>
          <Layer type="line" id="live-route-line" paint={ROUTE_LINE_PAINT} layout={ROUTE_LINE_LAYOUT} />
        </GeoJSONSource>
        {firstPoint ? <RouteMarker coordinate={firstPoint} kind="start" /> : null}
      </Map>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: colors.primarySoft,
  },
});
