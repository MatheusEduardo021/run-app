import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { BottomTabNavigationOptions } from 'expo-router/tabs';
import type { ComponentProps } from 'react';

import { colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
type TabIconProps = Parameters<NonNullable<BottomTabNavigationOptions['tabBarIcon']>>[0];

/** Ícone "cheio" quando a aba está ativa e "contorno" quando inativa. */
const tabIcon = (active: IconName, inactive: IconName) =>
  function TabIcon({ color, focused, size }: TabIconProps) {
    return <Ionicons name={focused ? active : inactive} size={size} color={typeof color === 'string' ? color : undefined} />;
  };

/**
 * Versão WEB da navegação inferior (só para a prévia no navegador).
 * No iPhone vale `_layout.tsx`, com as abas nativas do sistema.
 */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tabs.Screen
        name="progress"
        options={{ title: 'Estatísticas', tabBarIcon: tabIcon('stats-chart', 'stats-chart-outline') }}
      />
      <Tabs.Screen
        name="challenges"
        options={{ title: 'Desafios', tabBarIcon: tabIcon('trophy', 'trophy-outline') }}
      />
      <Tabs.Screen name="history" options={{ title: 'Histórico', tabBarIcon: tabIcon('time', 'time-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil', tabBarIcon: tabIcon('person', 'person-outline') }} />
    </Tabs>
  );
}
