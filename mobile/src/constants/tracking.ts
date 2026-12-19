import { LocationAccuracy } from 'expo-location';

/**
 * Parâmetros do rastreamento GPS, todos em um só lugar.
 * Ajustar o comportamento do GPS = mudar números aqui, não caçar no código.
 */
export const TRACKING = {
  /** Precisão pedida ao iPhone. "BestForNavigation" usa GPS + sensores. */
  accuracy: LocationAccuracy.BestForNavigation,
  /** Intervalo mínimo entre leituras (ms). */
  timeIntervalMs: 1000,
  /** O iPhone só avisa após andarmos pelo menos isto (m). */
  distanceIntervalMeters: 2,

  /** Leituras com erro maior que isto (m) são descartadas. */
  maxAcceptedAccuracyMeters: 25,
  /** Antes de começar, esperamos o sinal ficar melhor que isto (m). */
  readyAccuracyMeters: 20,
  /** Deslocamentos menores que isto (m) são tratados como "tremida" do GPS. */
  minStepMeters: 3,

  /** Limites que dependem da atividade (correndo ou pedalando). */
  byKind: {
    run: {
      /** Acima disto (m/s ≈ 43 km/h) consideramos um salto impossível correndo. */
      maxPlausibleSpeedMps: 12,
      /**
       * Velocidade medida pelo GPS abaixo disto (m/s ≈ 1,8 km/h) = parado.
       * Parado, a posição "passeia" alguns metros; sem este filtro isso virava distância.
       */
      minMovingSpeedMps: 0.5,
    },
    bike: {
      /** ≈ 90 km/h: acima disso é salto do GPS, mesmo numa descida. */
      maxPlausibleSpeedMps: 25,
      /** ≈ 3,6 km/h: abaixo disso a bike está parada (ou sendo empurrada devagar). */
      minMovingSpeedMps: 1,
    },
  },

  /** Peso da leitura nova na suavização da velocidade (0 a 1). */
  speedSmoothingFactor: 0.3,
  /** Sem leituras por este tempo (ms), a velocidade atual cai para zero. */
  stationaryTimeoutMs: 6000,
  /** Velocidade máxima só é considerada após este tempo em movimento (ms). */
  maxSpeedWarmupMs: 20000,

  /** Contagem regressiva antes de iniciar (s). */
  countdownSeconds: 3,
} as const;
