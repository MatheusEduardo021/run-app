import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { ApiError, apiRequest } from '@/services/api/apiClient';
import { signInWithApple } from '@/services/auth/appleSignIn';
import { signInWithGoogle, signOutFromGoogle } from '@/services/auth/googleSignIn';
import { clearSession, loadSession, saveSession } from '@/services/auth/sessionStorage';
import type { AuthUser, Session, TokenResponse } from '@/types/auth';

/**
 * Sessão da conta (login na API). Fica disponível para o app todo, como o perfil.
 *
 * Ao abrir o app, a sessão salva é usada na hora (o app continua funcionando offline);
 * em seguida o token é conferido na API: se ela disser 401 (token vencido/inválido), sai da conta.
 */

type AuthContextValue = {
  session: Session | null;
  isLoading: boolean;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  /** Devolvem false se o usuário cancelou a janela do provedor. */
  signInWithApple: () => Promise<boolean>;
  signInWithGoogle: () => Promise<boolean>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const signOut = useCallback(async () => {
    setSession(null);
    await clearSession();
    await signOutFromGoogle();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = await loadSession().catch(() => null);
      if (cancelled) return;
      setSession(saved);
      setIsLoading(false);
      if (!saved) return;

      try {
        const user = await apiRequest<AuthUser>('/auth/me', { token: saved.token });
        if (cancelled) return;
        const refreshed = { token: saved.token, user };
        setSession(refreshed);
        await saveSession(refreshed);
      } catch (error) {
        if (!cancelled && error instanceof ApiError && error.status === 401) {
          await signOut();
        }
        // Sem rede: mantém a sessão salva.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [signOut]);

  const startSession = useCallback(async (response: TokenResponse) => {
    const next = { token: response.access_token, user: response.user };
    await saveSession(next);
    setSession(next);
  }, []);

  const signInWithPassword = useCallback(
    async (email: string, password: string) => {
      const response = await apiRequest<TokenResponse>('/auth/login', { method: 'POST', body: { email, password } });
      await startSession(response);
    },
    [startSession],
  );

  const register = useCallback(
    async (email: string, password: string) => {
      await apiRequest<AuthUser>('/auth/register', { method: 'POST', body: { email, password } });
      await signInWithPassword(email, password);
    },
    [signInWithPassword],
  );

  const appleSignIn = useCallback(async () => {
    const result = await signInWithApple();
    if (!result) return false;
    const response = await apiRequest<TokenResponse>('/auth/apple', {
      method: 'POST',
      body: { identity_token: result.identityToken, name: result.fullName },
    });
    await startSession(response);
    return true;
  }, [startSession]);

  const googleSignIn = useCallback(async () => {
    const idToken = await signInWithGoogle();
    if (!idToken) return false;
    const response = await apiRequest<TokenResponse>('/auth/google', { method: 'POST', body: { id_token: idToken } });
    await startSession(response);
    return true;
  }, [startSession]);

  const value = useMemo(
    () => ({
      session,
      isLoading,
      signInWithPassword,
      register,
      signInWithApple: appleSignIn,
      signInWithGoogle: googleSignIn,
      signOut,
    }),
    [session, isLoading, signInWithPassword, register, appleSignIn, googleSignIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  }
  return context;
}
