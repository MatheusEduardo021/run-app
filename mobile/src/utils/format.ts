import { LOCALE } from '@/constants/app';

/**
 * Funções de formatação: transformam números "crus" em textos para a tela.
 * Mantê-las aqui evita que cada tela formate de um jeito diferente.
 */

const decimal = (value: number, digits: number) =>
  value.toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** 1234 → "1,23" (km) */
export const formatDistanceKm = (meters: number) => decimal(meters / 1000, 2);

/** 9.87 → "9,9" (km/h) */
export const formatSpeedKmh = (kmh: number) => decimal(kmh, 1);

/** 312.4 → "312" (kcal) */
export const formatEnergyKcal = (kcal: number) => Math.round(kcal).toLocaleString(LOCALE);

const pad = (value: number) => String(value).padStart(2, '0');

/** Cronômetro: 3725000 → "1:02:05", 125000 → "02:05" */
export function formatClock(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

/** Duração resumida: 3725000 → "1h 02min", 540000 → "9 min" */
export function formatDurationShort(durationMs: number): string {
  const totalMinutes = Math.round(durationMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${pad(minutes)}min` : `${minutes} min`;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "quarta-feira, 17 de dezembro" */
export const formatLongDate = (timestamp: number) =>
  capitalize(new Date(timestamp).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }));

/**
 * Ritmo médio ("pace") em minutos por km, como "5:42".
 * Sem distância suficiente para calcular, mostra "--:--".
 */
export function formatPace(distanceMeters: number, durationMs: number): string {
  if (distanceMeters < 10 || durationMs <= 0) return '--:--';
  const secondsPerKm = Math.round(durationMs / 1000 / (distanceMeters / 1000));
  if (secondsPerKm >= 100 * 60) return '--:--';
  const minutes = Math.floor(secondsPerKm / 60);
  const seconds = String(secondsPerKm % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

/** "17 de dezembro" */
export const formatDayMonth = (timestamp: number) =>
  new Date(timestamp).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' });

/** "17/12/2026" */
export const formatShortDate = (timestamp: number) =>
  new Date(timestamp).toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit', year: 'numeric' });

/** "07:45" */
export const formatTime = (timestamp: number) =>
  new Date(timestamp).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });

/** "dezembro de 2026" */
export const formatMonthYear = (timestamp: number) =>
  capitalize(new Date(timestamp).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' }));

/** Letra do dia da semana: "D", "S", "T"... */
export const formatWeekdayInitial = (timestamp: number) =>
  new Date(timestamp).toLocaleDateString(LOCALE, { weekday: 'narrow' }).toUpperCase();

/** Saudação conforme o horário. */
export function greetingForHour(hour: number): string {
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}
