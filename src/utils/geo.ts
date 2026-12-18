import type { Coordinate } from '@/types/activity';

const EARTH_RADIUS_METERS = 6_371_000;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * Distância em metros entre duas coordenadas, pela fórmula de Haversine.
 *
 * A Terra é (quase) uma esfera, então não dá para usar a régua de Pitágoras
 * com latitude/longitude. Haversine calcula a distância "por cima" da esfera.
 */
export function distanceBetween(from: Coordinate, to: Coordinate): number {
  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLon = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(deltaLon / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
}

/** Converte metros por segundo em quilômetros por hora. */
export const metersPerSecondToKmh = (mps: number) => mps * 3.6;

export type MapRegion = Coordinate & { latitudeDelta: number; longitudeDelta: number };

/** Região mínima (~250 m) usada quando o percurso é muito curto. */
const MIN_REGION_DELTA = 0.0025;

/**
 * Calcula a região do mapa que enquadra todos os pontos, com uma margem.
 * Serve de ponto de partida antes do ajuste fino (fitToCoordinates).
 */
export function regionForCoordinates(coordinates: Coordinate[], paddingFactor = 1.4): MapRegion | null {
  if (coordinates.length === 0) return null;

  const latitudes = coordinates.map((c) => c.latitude);
  const longitudes = coordinates.map((c) => c.longitude);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLon = Math.min(...longitudes);
  const maxLon = Math.max(...longitudes);

  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * paddingFactor, MIN_REGION_DELTA),
    longitudeDelta: Math.max((maxLon - minLon) * paddingFactor, MIN_REGION_DELTA),
  };
}
