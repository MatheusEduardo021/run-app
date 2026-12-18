import { NativeTabs } from 'expo-router/native-tabs';

import { colors } from '@/theme';

/**
 * Navegação inferior com as 4 seções principais do Run!.
 *
 * Usa as abas NATIVAS do sistema (UITabBarController no iPhone), e não uma
 * barra desenhada em JavaScript. Por isso ela tem o desfoque, as animações,
 * o "toque de novo para voltar ao topo" e, no iOS 26, o visual Liquid Glass,
 * exatamente como nos apps da Apple (Human Interface Guidelines).
 * Os ícones são SF Symbols: contorno quando inativa, preenchido quando ativa.
 */
export default function TabsLayout() {
  return (
    <NativeTabs
      tintColor={colors.primary}
      iconColor={{ default: colors.textMuted, selected: colors.primary }}
      labelStyle={{
        default: { color: colors.textMuted, fontSize: 10, fontWeight: '500' },
        selected: { color: colors.primary, fontSize: 10, fontWeight: '600' },
      }}
      backgroundColor={colors.surface}
      blurEffect="systemChromeMaterialDark"
      minimizeBehavior="onScrollDown"
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
        <NativeTabs.Trigger.Label>Início</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="progress">
        <NativeTabs.Trigger.Icon sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }} md="bar_chart" />
        <NativeTabs.Trigger.Label>Estatísticas</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="challenges">
        <NativeTabs.Trigger.Icon sf={{ default: 'trophy', selected: 'trophy.fill' }} md="emoji_events" />
        <NativeTabs.Trigger.Label>Desafios</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Icon sf={{ default: 'clock', selected: 'clock.fill' }} md="history" />
        <NativeTabs.Trigger.Label>Histórico</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md="person" />
        <NativeTabs.Trigger.Label>Perfil</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
