import * as AppleAuthentication from 'expo-apple-authentication';
import { Platform } from 'react-native';

/**
 * "Entrar com a Apple" (conta Apple / iCloud). Funciona no iPhone, inclusive no Expo Go.
 * Devolve o identity token (JWT da Apple) que a API confere, ou null se o usuário cancelar.
 */

export type AppleSignInResult = {
  identityToken: string;
  /** A Apple só informa o nome no PRIMEIRO login neste app. */
  fullName: string | null;
};

export async function isAppleSignInAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  return AppleAuthentication.isAvailableAsync();
}

export async function signInWithApple(): Promise<AppleSignInResult | null> {
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    });
    if (!credential.identityToken) {
      throw new Error('A Apple não devolveu o token de identidade.');
    }
    const fullName = credential.fullName ? AppleAuthentication.formatFullName(credential.fullName) : '';
    return { identityToken: credential.identityToken, fullName: fullName.trim() || null };
  } catch (error) {
    if (isCodedError(error) && error.code === 'ERR_REQUEST_CANCELED') return null;
    throw error;
  }
}

function isCodedError(error: unknown): error is { code: string } {
  return typeof error === 'object' && error !== null && 'code' in error;
}
