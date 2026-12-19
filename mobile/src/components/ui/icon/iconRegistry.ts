import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { SFSymbol } from 'expo-symbols';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

/**
 * Catálogo de ícones do Run!.
 *
 * Cada ícone tem um nome "do app" e duas versões:
 * - `sf`: o SF Symbol, a família de ícones nativa da Apple (iPhone).
 * - `ionicon`: um ícone parecido para web/Android, onde SF Symbols não existem.
 *
 * Assim as telas pedem "time" ou "trash" sem saber qual plataforma está rodando.
 * O TypeScript confere que cada nome de SF Symbol realmente existe.
 */
export const ICONS = {
  alert: { sf: 'exclamationmark.circle', ionicon: 'alert-circle-outline' },
  time: { sf: 'clock', ionicon: 'time-outline' },
  run: { sf: 'figure.run', ionicon: 'walk-outline' },
  bike: { sf: 'bicycle', ionicon: 'bicycle-outline' },
  edit: { sf: 'square.and.pencil', ionicon: 'create-outline' },
  distance: { sf: 'point.topleft.down.curvedto.point.bottomright.up', ionicon: 'navigate-outline' },
  iphone: { sf: 'iphone', ionicon: 'phone-portrait-outline' },
  location: { sf: 'location', ionicon: 'location-outline' },
  locationFill: { sf: 'location.fill', ionicon: 'location' },
  offline: { sf: 'icloud.slash', ionicon: 'cloud-offline-outline' },
  settings: { sf: 'gearshape', ionicon: 'settings-outline' },
  trash: { sf: 'trash', ionicon: 'trash-outline' },
  play: { sf: 'play.fill', ionicon: 'play' },
  pause: { sf: 'pause.fill', ionicon: 'pause' },
  stop: { sf: 'stop.fill', ionicon: 'stop' },
  checkmark: { sf: 'checkmark', ionicon: 'checkmark' },
  chevronForward: { sf: 'chevron.right', ionicon: 'chevron-forward' },
  chevronBack: { sf: 'chevron.left', ionicon: 'chevron-back' },
  speed: { sf: 'speedometer', ionicon: 'speedometer-outline' },
  maxSpeed: { sf: 'bolt', ionicon: 'rocket-outline' },
  energy: { sf: 'flame', ionicon: 'flame-outline' },
  calendar: { sf: 'calendar', ionicon: 'calendar-outline' },
  map: { sf: 'map', ionicon: 'map-outline' },
  camera: { sf: 'camera.fill', ionicon: 'camera' },
  flag: { sf: 'flag.checkered', ionicon: 'flag' },
  save: { sf: 'square.and.arrow.down', ionicon: 'download-outline' },
  share: { sf: 'square.and.arrow.up', ionicon: 'share-outline' },
  success: { sf: 'checkmark.circle.fill', ionicon: 'checkmark-circle' },
  failure: { sf: 'xmark.circle.fill', ionicon: 'close-circle' },
  photo: { sf: 'photo.on.rectangle', ionicon: 'images-outline' },
  goal: { sf: 'target', ionicon: 'flag-outline' },
  bell: { sf: 'bell.fill', ionicon: 'notifications-outline' },
  bonus: { sf: 'star.fill', ionicon: 'star' },
  trophy: { sf: 'trophy.fill', ionicon: 'trophy' },
  plus: { sf: 'plus', ionicon: 'add' },
  minus: { sf: 'minus', ionicon: 'remove' },
  medal: { sf: 'medal.fill', ionicon: 'medal' },
  lock: { sf: 'lock.fill', ionicon: 'lock-closed' },
  sunrise: { sf: 'sunrise.fill', ionicon: 'sunny' },
  moon: { sf: 'moon.stars.fill', ionicon: 'moon' },
  account: { sf: 'person.crop.circle', ionicon: 'person-circle-outline' },
  logout: { sf: 'rectangle.portrait.and.arrow.right', ionicon: 'log-out-outline' },
} as const satisfies Record<string, { sf: SFSymbol; ionicon: IoniconName }>;

export type IconName = keyof typeof ICONS;
