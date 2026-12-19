import type { LineLayerSpecification, LngLat, LngLatBounds } from '@maplibre/maplibre-react-native';

import { colors } from '@/theme';
import type { Coordinate } from '@/types/activity';
import type { RouteLine } from '@/utils/route';

/**
 * Peças comuns dos mapas do Android (MapLibre + OpenStreetMap).
 *
 * No Android não usamos o Google Maps (exigiria chave e cartão): o mapa é o MapLibre,
 * de código aberto, com o estilo "Liberty" do OpenFreeMap (dados do OpenStreetMap),
 * grátis e sem chave. A atribuição do OpenStreetMap aparece sozinha no canto do mapa.
 */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

export const toLngLat = (c: Coordinate): LngLat => [c.longitude, c.latitude];

/** As linhas do percurso como GeoJSON; `repeated` decide a cor (volta = azul). */
export function routeGeoJSON(lines: RouteLine[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: lines
      .filter((line) => line.coordinates.length >= 2)
      .map((line) => ({
        type: 'Feature',
        properties: { repeated: line.repeated },
        geometry: { type: 'LineString', coordinates: line.coordinates.map(toLngLat) },
      })),
  };
}

export const ROUTE_LINE_PAINT: LineLayerSpecification['paint'] = {
  'line-color': ['case', ['get', 'repeated'], colors.routeRepeat, colors.routeLine],
  'line-width': 5,
};

export const ROUTE_LINE_LAYOUT: LineLayerSpecification['layout'] = { 'line-cap': 'round', 'line-join': 'round' };

/** Caixa que contém todos os pontos (oeste, sul, leste, norte). */
export function boundsFor(coordinates: Coordinate[]): LngLatBounds | null {
  if (coordinates.length === 0) return null;
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { latitude, longitude } of coordinates) {
    west = Math.min(west, longitude);
    east = Math.max(east, longitude);
    south = Math.min(south, latitude);
    north = Math.max(north, latitude);
  }
  return [west, south, east, north];
}
