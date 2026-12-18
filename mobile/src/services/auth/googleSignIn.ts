import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

/**
 * "Entrar com o Google" via @react-native-google-signin/google-signin.
 *
 * Essa biblioteca tem código nativo que NÃO existe no Expo Go: lá o botão fica escondido.
 * Para usar, é preciso um development build (`npx expo run:ios` ou `eas build --profile development`)
 * com os client IDs do Google Cloud em:
 *   EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID  (obrigatório no iPhone)
 *   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID  (obrigatório no Android; opcional no iPhone)
 *
 * A biblioteca é carregada com require() só quando disponível, porque importá-la no
 * Expo Go quebraria o app inteiro na abertura.
 */

type GoogleSignInModule = typeof import('@react-native-google-signin/google-signin');

const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

export type GoogleAvailability = { available: true } | { available: false; reason: string };

export function getGoogleSignInAvailability(): GoogleAvailability {
  if (Platform.OS === 'web') return { available: false, reason: 'Login com Google não disponível na prévia web.' };
  if (isRunningInExpoGo()) {
    return { available: false, reason: 'Login com Google precisa de um development build (não funciona no Expo Go).' };
  }
  if (Platform.OS === 'ios' && !IOS_CLIENT_ID) {
    return { available: false, reason: 'Defina EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID para ativar o login com Google.' };
  }
  if (Platform.OS === 'android' && !WEB_CLIENT_ID) {
    return { available: false, reason: 'Defina EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID para ativar o login com Google.' };
  }
  return { available: true };
}

let configuredModule: GoogleSignInModule | null = null;

function getModule(): GoogleSignInModule {
  if (!configuredModule) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-google-signin/google-signin') as GoogleSignInModule;
    mod.GoogleSignin.configure({ iosClientId: IOS_CLIENT_ID, webClientId: WEB_CLIENT_ID });
    configuredModule = mod;
  }
  return configuredModule;
}

/** Abre o login do Google. Devolve o ID token, ou null se o usuário cancelar. */
export async function signInWithGoogle(): Promise<string | null> {
  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } = getModule();
  try {
    await GoogleSignin.hasPlayServices();
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    if (!response.data.idToken) throw new Error('O Google não devolveu o token de identidade.');
    return response.data.idToken;
  } catch (error) {
    if (isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED) return null;
    if (isErrorWithCode(error) && error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error('O Google Play Services não está disponível neste aparelho.');
    }
    throw error;
  }
}

/** Esquece a conta Google escolhida, para o próximo login poder escolher outra. */
export async function signOutFromGoogle(): Promise<void> {
  if (!getGoogleSignInAvailability().available) return;
  try {
    await getModule().GoogleSignin.signOut();
  } catch (error) {
    console.warn('[Run] Falha ao sair do Google', error);
  }
}
