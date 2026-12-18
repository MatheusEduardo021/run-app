import * as SecureStore from 'expo-secure-store';

import type { Session } from '@/types/auth';

/**
 * Guarda a sessão (token + usuário) no Keychain do iPhone via SecureStore.
 * Na web, o arquivo `sessionStorage.web.ts` substitui este.
 */
const KEY = 'pace.session';

export async function loadSession(): Promise<Session | null> {
  const raw = await SecureStore.getItemAsync(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    await SecureStore.deleteItemAsync(KEY);
    return null;
  }
}

export async function saveSession(session: Session): Promise<void> {
  await SecureStore.setItemAsync(KEY, JSON.stringify(session));
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
