import type { Coordinate, TrackPoint } from '@/types/activity';

/** Uma linha do percurso no mapa. `repeated` = passando de novo por onde já correu. */
export type RouteLine = { coordinates: Coordinate[]; repeated: boolean };

const REPEAT = {
  /** Um ponto a até esta distância (m) de um trecho antigo conta como "passando de novo". */
  radiusMeters: 12,
  /**
   * Só comparamos com pontos que ficaram pelo menos isto (m) para trás no percurso.
   * Sem isso, os pontos recém-gravados (logo atrás de você) contariam como repetidos.
   */
  minGapMeters: 60,
  /** Trechos repetidos menores que isto (m) são ignorados (ex.: só cruzar uma rua já percorrida). */
  minStretchMeters: 25,
} as const;

const METERS_PER_DEGREE = 111_320;

/**
 * Divide o percurso em linhas para o mapa:
 * - cada pausa começa uma linha nova (não desenhamos uma reta falsa entre a pausa e a retomada);
 * - quando você passa de novo por um lugar onde já correu (a volta), a linha muda para
 *   `repeated: true` e o mapa a pinta com outra cor.
 *
 * Usa uma grade de quadrados de 12 m para comparar cada ponto só com os pontos
 * próximos, então continua rápido mesmo em corridas longas.
 */
export function splitRouteByRepeats(points: TrackPoint[]): RouteLine[] {
  const count = points.length;
  if (count === 0) return [];

  // Converte para metros num plano local (precisão de sobra para distâncias de poucos km).
  const origin = points[0];
  const metersPerDegreeLon = METERS_PER_DEGREE * Math.cos((origin.latitude * Math.PI) / 180);
  const xs = points.map((p) => (p.longitude - origin.longitude) * metersPerDegreeLon);
  const ys = points.map((p) => (p.latitude - origin.latitude) * METERS_PER_DEGREE);
  const distance = (a: number, b: number) => Math.hypot(xs[a] - xs[b], ys[a] - ys[b]);

  // Distância percorrida até cada ponto (o "salto" de uma pausa não conta).
  const along = new Array<number>(count).fill(0);
  for (let i = 1; i < count; i++) {
    const sameSegment = points[i].segment === points[i - 1].segment;
    along[i] = along[i - 1] + (sameSegment ? distance(i, i - 1) : 0);
  }

  const cellOf = (i: number) => [Math.floor(xs[i] / REPEAT.radiusMeters), Math.floor(ys[i] / REPEAT.radiusMeters)];
  const grid = new Map<string, number[]>();
  const repeated = new Array<boolean>(count).fill(false);

  for (let i = 0; i < count; i++) {
    const [cx, cy] = cellOf(i);
    search: for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const j of grid.get(`${cx + dx},${cy + dy}`) ?? []) {
          if (along[i] - along[j] >= REPEAT.minGapMeters && distance(i, j) <= REPEAT.radiusMeters) {
            repeated[i] = true;
            break search;
          }
        }
      }
    }
    const key = `${cx},${cy}`;
    const cell = grid.get(key);
    if (cell) cell.push(i);
    else grid.set(key, [i]);
  }

  // Descarta trechos repetidos curtos demais (cruzamentos).
  for (let start = 0; start < count; ) {
    if (!repeated[start]) {
      start++;
      continue;
    }
    let end = start;
    while (end + 1 < count && repeated[end + 1] && points[end + 1].segment === points[start].segment) end++;
    if (along[end] - along[start] < REPEAT.minStretchMeters) repeated.fill(false, start, end + 1);
    start = end + 1;
  }

  const lines: RouteLine[] = [];
  let current: RouteLine | null = null;
  for (let i = 0; i < count; i++) {
    const coordinate = { latitude: points[i].latitude, longitude: points[i].longitude };
    const newSegment = i === 0 || points[i].segment !== points[i - 1].segment;
    if (current && !newSegment && current.repeated === repeated[i]) {
      current.coordinates.push(coordinate);
      continue;
    }
    // Mudou de cor no mesmo trecho: a linha nova começa no ponto anterior para não ficar um buraco.
    const previous: Coordinate | null = current && !newSegment ? current.coordinates[current.coordinates.length - 1] : null;
    current = { coordinates: previous ? [previous, coordinate] : [coordinate], repeated: repeated[i] };
    lines.push(current);
  }
  return lines;
}

export const toCoordinates = (points: TrackPoint[]): Coordinate[] =>
  points.map(({ latitude, longitude }) => ({ latitude, longitude }));
