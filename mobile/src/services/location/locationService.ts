import * as Location from 'expo-location';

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

const toReading = (location: Location.LocationObject): LocationReading => ({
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
