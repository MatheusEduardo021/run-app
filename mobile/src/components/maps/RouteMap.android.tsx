import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme';
import type { TrackPoint } from '@/types/activity';
import { splitRouteByRepeats, toCoordinates } from '@/utils/route';
import { boundsFor, MAP_STYLE_URL, ROUTE_LINE_LAYOUT, ROUTE_LINE_PAINT, routeGeoJSON } from './mapLibreRoute';
import { RouteMarker } from './RouteMarker';

type RouteMapProps = {
  points: TrackPoint[];
  style?: StyleProp<ViewStyle>;
  interactive?: boolean;
  edgePadding?: number;
  onReady?: () => void;
};

/**
 * Percurso COMPLETO de uma atividade finalizada (versão Android, OpenStreetMap).
 * Mesmas props da versão do iPhone (`RouteMap.tsx`).
 */
export function RouteMap({ points, style, interactive = false, edgePadding = 48, onReady }: RouteMapProps) {
  const coordinates = useMemo(() => toCoordinates(points), [points]);
  const route = useMemo(() => routeGeoJSON(splitRouteByRepeats(points)), [points]);
  const bounds = boundsFor(coordinates);
  const start = coordinates[0];
  const end = coordinates[coordinates.length - 1];
  const padding = { top: edgePadding, right: edgePadding, bottom: edgePadding, left: edgePadding };

  return (
    <View style={[styles.container, style]}>
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={MAP_STYLE_URL}
        // "texture" permite fotografar o mapa para a imagem de compartilhar.
        androidView="texture"
        dragPan={interactive}
        touchZoom={interactive}
        doubleTapZoom={interactive}
        touchRotate={false}
        touchPitch={false}
        compass={false}
        logo={false}
        onDidFinishRenderingMapFully={() => onReady?.()}
      >
        <Camera
          initialViewState={
            bounds ? { bounds, padding } : start ? { center: [start.longitude, start.latitude], zoom: 15 } : undefined
          }
        />
        <GeoJSONSource id="route" data={route}>
          <Layer type="line" id="route-line" paint={ROUTE_LINE_PAINT} layout={ROUTE_LINE_LAYOUT} />
        </GeoJSONSource>
        {start ? <RouteMarker coordinate={start} kind="start" /> : null}
        {end && coordinates.length >= 2 ? <RouteMarker coordinate={end} kind="end" /> : null}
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
