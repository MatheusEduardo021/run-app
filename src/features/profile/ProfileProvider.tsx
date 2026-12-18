import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { cleanupAvatars } from '@/services/files/avatarStorage';
import { getProfile, saveProfile } from '@/services/database/profileRepository';
import type { ProfileInput, UserProfile } from '@/types/profile';

/**
 * O perfil é usado em várias telas (Home, Perfil, cálculo de energia).
 * Um "Context" do React deixa esse dado disponível para todas elas
 * sem precisar passá-lo de componente em componente.
 */

type ProfileContextValue = {
  profile: UserProfile | null;
  isLoading: boolean;
  updateProfile: (input: ProfileInput) => Promise<void>;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getProfile(db)
      .then(setProfile)
      .catch((error: unknown) => console.error('[PACE] Falha ao carregar o perfil', error))
      .finally(() => setIsLoading(false));
  }, [db]);

  const updateProfile = useCallback(
    async (input: ProfileInput) => {
      await saveProfile(db, input);
      setProfile(input);
      try {
        cleanupAvatars(input.avatarUri);
      } catch (error) {
        // Limpar fotos antigas é só "faxina": se falhar, o perfil continua salvo.
        console.warn('[PACE] Não foi possível remover avatares antigos', error);
      }
    },
    [db],
  );

  const value = useMemo(() => ({ profile, isLoading, updateProfile }), [profile, isLoading, updateProfile]);

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error('useProfile precisa estar dentro de <ProfileProvider>.');
  }
  return context;
}
