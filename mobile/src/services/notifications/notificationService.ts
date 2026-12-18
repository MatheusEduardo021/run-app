import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Notificações LOCAIS: criadas e agendadas pelo próprio iPhone, sem servidor
 * e sem conta (por isso funcionam no Expo Go). Nada sai do aparelho.
 * Na prévia web as funções simplesmente não fazem nada.
 */

const isSupported = Platform.OS !== 'web';

/** Mostra o aviso mesmo com o app aberto (por padrão o iOS esconderia). */
export function configureNotifications() {
  if (!isSupported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function hasNotificationPermission(): Promise<boolean> {
  if (!isSupported) return false;
  const status = await Notifications.getPermissionsAsync();
  return status.granted;
}

/** Pede permissão (o iOS mostra o pedido só uma vez; depois, só nos Ajustes). */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!isSupported) return false;
  if (await hasNotificationPermission()) return true;
  const status = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return status.granted;
}

export type LocalNotification = { title: string; body: string };

/** Mostra um aviso agora mesmo. */
export async function notifyNow({ title, body }: LocalNotification): Promise<void> {
  if (!(await hasNotificationPermission())) return;
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
}

/** Troca TODOS os avisos agendados pela lista nova (evita lembretes duplicados). */
export async function replaceScheduledNotifications(items: (LocalNotification & { date: number })[]): Promise<void> {
  if (!isSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (items.length === 0 || !(await hasNotificationPermission())) return;
  for (const item of items) {
    await Notifications.scheduleNotificationAsync({
      content: { title: item.title, body: item.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.date },
    });
  }
}
