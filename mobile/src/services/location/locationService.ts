import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { TRACKING } from '@/constants/tracking';
import type { TrackPoint } from '@/types/activity';

/**
 * Camada fina sobre o expo-location.
 *
 * O resto do app NÃO importa expo-location diretamente: fala só com este
 * serviço. Se um dia trocarmos a biblioteca, mudamos apenas este arquivo.
 *
 * Privacidade: só pedimos permissão "enquanto o app está em uso" e só
 * observamos a posição quando uma corrida (ou a preparação dela) está ativa.
 * Durante a corrida o GPS continua com a tela travada: como a gravação começa
 * com o app aberto, o iOS permite isso sem a permissão "Sempre" e mostra o
 * indicador azul de localização no topo da tela.
 */

export type LocationPermissionState = 'granted' | 'denied' | 'undetermined';

export type LocationReading = Omit<TrackPoint, 'segment'>;

export type PermissionResult = {
  state: LocationPermissionState;
  /** No iOS o usuário pode desligar a "Localização Precisa". */
  isPrecise: boolean;
  canAskAgain: boolean;
};

const toPermissionResult = (response: Location.LocationPermissionResponse): PermissionResult => ({
  state: response.granted ? 'granted' : response.canAskAgain ? 'undetermined' : 'denied',
  isPrecise: response.ios?.accuracy !== 'reduced',
  canAskAgain: response.canAskAgain,
});

export const isLocationServiceEnabled = () => Location.hasServicesEnabledAsync();

export async function getLocationPermission(): Promise<PermissionResult> {
  return toPermissionResult(await Location.getForegroundPermissionsAsync());
}

export async function requestLocationPermission(): Promise<PermissionResult> {
  return toPermissionResult(await Location.requestForegroundPermissionsAsync());
}

export const toReading = (location: Location.LocationObject): LocationReading => ({
  latitude: location.coords.latitude,
  longitude: location.coords.longitude,
  altitude: location.coords.altitude,
  accuracy: location.coords.accuracy,
  // O iOS devolve -1 quando não sabe a velocidade: tratamos como "sem dado".
  speedMps: location.coords.speed !== null && location.coords.speed >= 0 ? location.coords.speed : null,
  timestamp: location.timestamp,
});

export type StopWatching = () => void;

/**
 * Começa a observar a posição. Retorna uma função para PARAR de observar.
 * Quem chama é responsável por chamar essa função (ex.: ao sair da tela).
 */
export async function watchLocation(
  onReading: (reading: LocationReading) => void,
  onError: (message: string) => void,
): Promise<StopWatching> {
  const subscription = await Location.watchPositionAsync(
    {
      accuracy: TRACKING.accuracy,
      timeInterval: TRACKING.timeIntervalMs,
      distanceInterval: TRACKING.distanceIntervalMeters,
    },
    (location) => onReading(toReading(location)),
    onError,
  );
  return () => subscription.remove();
}

/**
 * GPS da corrida em segundo plano (tela travada ou outro app aberto).
 *
 * O iOS entrega as posições para uma "tarefa" registrada no TaskManager. A tarefa
 * precisa ser definida no carregamento do app (fora de componentes); ela só repassa
 * as leituras para quem estiver ouvindo (a tela da corrida).
 */
const RUN_LOCATION_TASK = 'run-location-updates';

type RunTrackingListener = {
  onReadings: (readings: LocationReading[]) => void;
  onError: (message: string) => void;
};

let runListener: RunTrackingListener | null = null;

const supportsBackgroundTracking = Platform.OS !== 'web';

if (supportsBackgroundTracking) {
  TaskManager.defineTask<{ locations?: Location.LocationObject[] }>(RUN_LOCATION_TASK, async ({ data, error }) => {
    if (error) {
      runListener?.onError(error.message);
      return;
    }
    const locations = data?.locations ?? [];
    if (locations.length > 0) runListener?.onReadings(locations.map(toReading));
  });
}

async function stopRunTask() {
  if (await Location.hasStartedLocationUpdatesAsync(RUN_LOCATION_TASK)) {
    await Location.stopLocationUpdatesAsync(RUN_LOCATION_TASK);
  }
}

/**
 * Liga o GPS da corrida com suporte a segundo plano. Retorna a função para desligar.
 * Lança erro se o aparelho não permitir (aí quem chama usa `watchLocation`).
 */
export async function startRunTracking(listener: RunTrackingListener): Promise<StopWatching> {
  if (!supportsBackgroundTracking) throw new Error('GPS em segundo plano indisponível nesta plataforma');
  runListener = listener;
  try {
    await Location.startLocationUpdatesAsync(RUN_LOCATION_TASK, {
      accuracy: TRACKING.accuracy,
      distanceInterval: TRACKING.distanceIntervalMeters,
      activityType: Location.ActivityType.Fitness,
      // Parado num semáforo, o iOS NÃO deve desligar o GPS sozinho.
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      // Android: GPS com a tela desligada exige um "serviço em primeiro plano", que aparece
      // como uma notificação fixa enquanto a atividade está sendo gravada.
      timeInterval: TRACKING.timeIntervalMs,
      foregroundService: {
        notificationTitle: 'Run! gravando sua atividade',
        notificationBody: 'O GPS continua medindo com a tela desligada. Toque para voltar.',
        notificationColor: '#45EE48',
        killServiceOnDestroy: true,
      },
    });
  } catch (error) {
    if (runListener === listener) runListener = null;
    throw error;
  }
  return () => {
    if (runListener === listener) runListener = null;
    stopRunTask().catch((error: unknown) => console.warn('[Run] Falha ao desligar o GPS', error));
  };
}

/**
 * Se o app foi fechado no meio de uma corrida, o iOS guarda a tarefa registrada.
 * Ao abrir o app de novo (sem corrida na tela), desligamos esse GPS esquecido.
 */
export function stopLeftoverRunTracking() {
  if (!supportsBackgroundTracking || runListener) return;
  stopRunTask().catch((error: unknown) => console.warn('[Run] Falha ao desligar o GPS antigo', error));
}
