use std::str::FromStr;

use sqlx::{
    sqlite::{SqliteConnectOptions, SqlitePoolOptions},
    SqlitePool,
};

/// Abre (criando se preciso) o banco SQLite e garante o esquema.
pub async fn connect(url: &str) -> Result<SqlitePool, sqlx::Error> {
    let options = SqliteConnectOptions::from_str(url)?
        .create_if_missing(true)
        .foreign_keys(true);
    // Banco em memória: uma única conexão, senão cada conexão veria um banco vazio diferente.
    let max = if url.contains(":memory:") { 1 } else { 5 };
    let pool = SqlitePoolOptions::new()
        .max_connections(max)
        .connect_with(options)
        .await?;
    migrate(&pool).await?;
    Ok(pool)
}

async fn migrate(pool: &SqlitePool) -> Result<(), sqlx::Error> {
    // `email` e `password_hash` podem ser nulos: quem entra só com Google/Apple
    // não tem senha, e a Apple pode não informar o e-mail.
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS users (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            email         TEXT UNIQUE,
            password_hash TEXT,
            name          TEXT,
            created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
        )",
    )
    .execute(pool)
    .await?;

    // Contas externas (Google/Apple) ligadas a um usuário.
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS identities (
            provider   TEXT NOT NULL,
            subject    TEXT NOT NULL,
            user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
            PRIMARY KEY (provider, subject)
        )",
    )
    .execute(pool)
    .await?;

    // Metas coletivas ("juntos"): a soma do grupo precisa bater o alvo no período.
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS groups (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            name         TEXT NOT NULL,
            period       TEXT NOT NULL CHECK (period IN ('week', 'month')),
            target_kind  TEXT NOT NULL CHECK (target_kind IN ('distance', 'runs')),
            target_value REAL NOT NULL,
            invite_code  TEXT NOT NULL UNIQUE,
            created_by   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
        )",
    )
    .execute(pool)
    .await?;

    // Só contam as corridas feitas depois de entrar (joined_at_ms).
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS group_members (
            group_id     INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
            user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            display_name TEXT NOT NULL,
            joined_at_ms INTEGER NOT NULL,
            PRIMARY KEY (group_id, user_id)
        )",
    )
    .execute(pool)
    .await?;

    // Resumo de cada corrida (sem percurso/GPS). `local_date` é a data no fuso de quem correu.
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS runs (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            started_at_ms INTEGER NOT NULL,
            local_date    TEXT NOT NULL,
            distance_m    REAL NOT NULL,
            duration_ms   INTEGER NOT NULL,
            UNIQUE (user_id, started_at_ms)
        )",
    )
    .execute(pool)
    .await?;
    sqlx::query("CREATE INDEX IF NOT EXISTS runs_user_date ON runs (user_id, local_date)")
        .execute(pool)
        .await?;
    Ok(())
}
