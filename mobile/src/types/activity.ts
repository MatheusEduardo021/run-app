/** Tipo da atividade: corrida (ou caminhada) ou pedalada. */
export type ActivityKind = 'run' | 'bike';

/** Um ponto GPS aceito pelos filtros durante a corrida. */
export type TrackPoint = {
  latitude: number;
  longitude: number;
  altitude: number | null;
  /** Precisão horizontal informada pelo iPhone, em metros. */
  accuracy: number | null;
  /** Velocidade informada pelo GPS, em m/s (pode não existir). */
  speedMps: number | null;
  /** Momento da leitura, em milissegundos desde 1970 (epoch). */
  timestamp: number;
  /**
   * Trecho da corrida. Começa em 0 e aumenta a cada pausa/retomada,
   * para que o mapa não ligue o ponto da pausa ao ponto da retomada
   * com uma linha reta "inventada".
   */
  segment: number;
};

export type Coordinate = Pick<TrackPoint, 'latitude' | 'longitude'>;

/** Números calculados de uma corrida. */
export type ActivityMetrics = {
  distanceMeters: number;
  /** Tempo em movimento (sem as pausas), em milissegundos. */
  durationMs: number;
  averageSpeedKmh: number;
  /** Null quando não há dados confiáveis suficientes. */
  maxSpeedKmh: number | null;
  energyKcal: number;
};

/** Corrida salva no banco (sem os pontos, para listas leves). */
export type ActivitySummary = ActivityMetrics & {
  id: number;
  kind: ActivityKind;
  startedAt: number;
  endedAt: number;
  pointCount: number;
};

/** Corrida completa, com todos os pontos para redesenhar o percurso. */
export type ActivityDetail = ActivitySummary & {
  points: TrackPoint[];
};

/** Dados enviados ao banco quando o usuário toca em FINALIZAR. */
export type NewActivity = ActivityMetrics & {
  kind: ActivityKind;
  startedAt: number;
  endedAt: number;
  points: TrackPoint[];
};
