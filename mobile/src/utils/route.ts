import type { Coordinate, TrackPoint } from '@/types/activity';

/**
 * Agrupa os pontos por trecho (segment). Cada trecho vira uma linha
 * separada no mapa, para não desenhar uma reta falsa entre o ponto
 * onde o usuário pausou e o ponto onde ele retomou.
 */
export function splitIntoSegments(points: TrackPoint[]): Coordinate[][] {
  const segments = new Map<number, Coordinate[]>();
  for (const point of points) {
    const line = segments.get(point.segment) ?? [];
    line.push({ latitude: point.latitude, longitude: point.longitude });
    segments.set(point.segment, line);
  }
  return [...segments.values()];
}

export const toCoordinates = (points: TrackPoint[]): Coordinate[] =>
  points.map(({ latitude, longitude }) => ({ latitude, longitude }));
