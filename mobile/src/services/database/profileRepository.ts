import type { SQLiteDatabase } from 'expo-sqlite';

import { resolveStoredAvatar, toStoredAvatar } from '@/services/files/avatarStorage';
import type { ProfileInput, UserProfile } from '@/types/profile';

/**
 * Repositório = a única parte do app que sabe escrever SQL do perfil.
 * As telas pedem "getProfile" sem saber que existe uma tabela por trás.
 */

type ProfileRow = {
  nickname: string;
  avatar_uri: string | null;
  weight_kg: number | null;
};

const toProfile = (row: ProfileRow): UserProfile => ({
  nickname: row.nickname,
  avatarUri: resolveStoredAvatar(row.avatar_uri),
  weightKg: row.weight_kg,
});

export async function getProfile(db: SQLiteDatabase): Promise<UserProfile | null> {
  const row = await db.getFirstAsync<ProfileRow>(
    'SELECT nickname, avatar_uri, weight_kg FROM profile WHERE id = 1',
  );
  return row ? toProfile(row) : null;
}

/** Cria ou atualiza o perfil (UPSERT: insere, ou atualiza se já existir). */
export async function saveProfile(db: SQLiteDatabase, input: ProfileInput): Promise<void> {
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO profile (id, nickname, avatar_uri, weight_kg, created_at, updated_at)
     VALUES (1, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       nickname = excluded.nickname,
       avatar_uri = excluded.avatar_uri,
       weight_kg = excluded.weight_kg,
       updated_at = excluded.updated_at`,
    input.nickname,
    toStoredAvatar(input.avatarUri),
    input.weightKg,
    now,
    now,
  );
}
