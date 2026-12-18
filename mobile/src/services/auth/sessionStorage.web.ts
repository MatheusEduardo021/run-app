import type { Session } from '@/types/auth';

/**
 * Prévia web: o SecureStore não existe no navegador, então a sessão fica no localStorage.
 * (Só para desenvolvimento; o app de verdade usa o Keychain do iPhone.)
 */
const KEY = 'pace.session';

export async function loadSession(): Promise<Session | null> {
  const raw = globalThis.localStorage?.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    globalThis.localStorage?.removeItem(KEY);
    return null;
  }
}

export async function saveSession(session: Session): Promise<void> {
  globalThis.localStorage?.setItem(KEY, JSON.stringify(session));
}

export async function clearSession(): Promise<void> {
  globalThis.localStorage?.removeItem(KEY);
}
