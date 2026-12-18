import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * Link de convite: pace://convite/ABC123 abre a tela de entrar já com o código.
 * (Precisa estar logado e com perfil; sem isso, o layout raiz leva ao login primeiro.)
 */
export default function InviteLinkScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <Redirect href={{ pathname: '/team/join', params: { code: code ?? '' } }} />;
}
