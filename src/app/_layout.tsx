import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

/**
 * Layout raiz do aplicativo.
 *
 * No Expo Router, o arquivo `_layout.tsx` "envolve" todas as telas da pasta.
 * Aqui definimos uma navegação em pilha (Stack): cada nova tela abre por cima
 * da anterior, como no app Ajustes do iPhone.
 *
 * Na Etapa 2 este layout vai ganhar a barra de abas inferior e o tema visual.
 */
export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
