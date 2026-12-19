import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Migrações do banco de dados.
 *
 * Cada item do array é uma "versão" do banco. O SQLite guarda a versão atual
 * em `PRAGMA user_version`. Ao abrir o app, rodamos só as migrações que
 * ainda não foram aplicadas. Para evoluir o banco no futuro, basta ADICIONAR
 * um novo item no final (nunca editar os antigos).
 */
const MIGRATIONS: readonly string[] = [
  // Versão 1: perfil, atividades e pontos GPS.
  `
  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    nickname TEXT NOT NULL,
    avatar_uri TEXT,
    weight_kg REAL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at INTEGER NOT NULL,
    ended_at INTEGER NOT NULL,
    duration_ms INTEGER NOT NULL,
    distance_m REAL NOT NULL,
    avg_speed_kmh REAL NOT NULL,
    max_speed_kmh REAL,
    energy_kcal REAL NOT NULL,
    point_count INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_activities_started_at ON activities (started_at);

  CREATE TABLE IF NOT EXISTS activity_points (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    activity_id INTEGER NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
    seq INTEGER NOT NULL,
    segment INTEGER NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    altitude REAL,
    accuracy REAL,
    speed_mps REAL,
    recorded_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_points_activity ON activity_points (activity_id, seq);
  `,
  // Versão 2: meta semanal opcional (no máximo uma, como o perfil).
  `
  CREATE TABLE IF NOT EXISTS weekly_goal (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    runs_per_week INTEGER NOT NULL,
    min_distance_m REAL NOT NULL,
    reminders_enabled INTEGER NOT NULL,
    reminder_hour INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  // Versão 3: minuto do lembrete (horário personalizado, ex.: 06:45).
  `
  ALTER TABLE weekly_goal ADD COLUMN reminder_minute INTEGER NOT NULL DEFAULT 0;
  `,
  // Versão 4: metas em grupo. Marca quais corridas já foram enviadas à API e guarda
  // as exclusões ainda não enviadas (para funcionar mesmo sem internet).
  `
  ALTER TABLE activities ADD COLUMN synced_at INTEGER;
  CREATE TABLE IF NOT EXISTS pending_run_deletions (
    started_at INTEGER PRIMARY KEY
  );
  `,
  // Versão 5: pedaladas. Tudo o que já existia é corrida; a meta escolhe se aceita bike.
  `
  ALTER TABLE activities ADD COLUMN kind TEXT NOT NULL DEFAULT 'run';
  ALTER TABLE weekly_goal ADD COLUMN includes_bike INTEGER NOT NULL DEFAULT 0;
  `,
];

type UserVersionRow = { user_version: number };

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  // WAL deixa as gravações mais rápidas e seguras; foreign_keys ativa o
  // "ON DELETE CASCADE" (apagar uma corrida apaga os pontos dela).
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<UserVersionRow>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;

  for (let version = currentVersion; version < MIGRATIONS.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
