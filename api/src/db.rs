//! Banco de dados: SQLite local (desenvolvimento e testes) ou Turso (SQLite na nuvem, produção).
//!
//! O dialeto é o mesmo nos dois casos, então todas as consultas funcionam igual.

use std::{sync::Arc, time::Duration};

use libsql::{Builder, Connection, Database, Row, Rows, Value};

use crate::error::ApiError;

/// Acesso ao banco, compartilhado entre as requisições.
#[derive(Clone)]
pub struct Db {
    database: Arc<Database>,
    kind: Kind,
}

#[derive(Clone)]
enum Kind {
    /// Arquivo local: uma conexão nova por requisição.
    File,
    /// Banco em memória (testes): uma única conexão, senão cada uma veria um banco vazio diferente.
    Memory(Connection),
    /// Turso: cada conexão é uma sessão HTTP com o servidor.
    Remote,
}

impl Db {
    /// Abre (criando se preciso) um arquivo SQLite local. `":memory:"` cria um banco temporário.
    /// Aceita também o formato antigo `sqlite://arquivo.db`.
    pub async fn open_local(path: &str) -> Result<Self, libsql::Error> {
        let path = path.strip_prefix("sqlite://").unwrap_or(path);
        let path = path.strip_prefix("sqlite:").unwrap_or(path);
        let database = Arc::new(Builder::new_local(path).build().await?);
        let kind = if path == ":memory:" {
            Kind::Memory(database.connect()?)
        } else {
            Kind::File
        };
        let db = Self { database, kind };
        db.migrate().await?;
        Ok(db)
    }

    /// Conecta a um banco do Turso (`libsql://<nome>.turso.io` + token).
    pub async fn open_remote(url: &str, auth_token: &str) -> Result<Self, libsql::Error> {
        let database = Arc::new(
            Builder::new_remote(url.to_string(), auth_token.to_string())
                .build()
                .await?,
        );
        let db = Self {
            database,
            kind: Kind::Remote,
        };
        db.migrate().await?;
        Ok(db)
    }

    /// Uma conexão pronta para uso (com chaves estrangeiras ligadas).
    pub async fn conn(&self) -> Result<Connection, libsql::Error> {
        match &self.kind {
            Kind::Memory(conn) => Ok(conn.clone()),
            Kind::File => {
                let conn = self.database.connect()?;
                conn.busy_timeout(Duration::from_secs(5))?;
                conn.execute("PRAGMA foreign_keys = ON", ()).await?;
                Ok(conn)
            }
            Kind::Remote => {
                let conn = self.database.connect()?;
                conn.execute("PRAGMA foreign_keys = ON", ()).await?;
                Ok(conn)
            }
        }
    }

    async fn migrate(&self) -> Result<(), libsql::Error> {
        let conn = self.conn().await?;
        for sql in SCHEMA {
            conn.execute(sql, ()).await?;
        }
        // SQLite não tem "ADD COLUMN IF NOT EXISTS": olhamos as colunas antes de acrescentar.
        for (table, column, definition) in ADDED_COLUMNS {
            let mut rows = conn
                .query(
                    &format!("SELECT 1 FROM pragma_table_info('{table}') WHERE name = ?1"),
                    libsql::params![*column],
                )
                .await?;
            if rows.next().await?.is_none() {
                conn.execute(
                    &format!("ALTER TABLE {table} ADD COLUMN {column} {definition}"),
                    (),
                )
                .await?;
            }
        }
        Ok(())
    }
}

const SCHEMA: &[&str] = &[
    // `email` e `password_hash` podem ser nulos: quem entra só com Google/Apple
    // não tem senha, e a Apple pode não informar o e-mail.
    "CREATE TABLE IF NOT EXISTS users (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        email         TEXT UNIQUE,
        password_hash TEXT,
        name          TEXT,
        created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    )",
    // Contas externas (Google/Apple) ligadas a um usuário.
    "CREATE TABLE IF NOT EXISTS identities (
        provider   TEXT NOT NULL,
        subject    TEXT NOT NULL,
        user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
        PRIMARY KEY (provider, subject)
    )",
    // Metas coletivas ("juntos"): a soma do grupo precisa bater o alvo no período.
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
    // Só contam as corridas feitas depois de entrar (joined_at_ms).
    "CREATE TABLE IF NOT EXISTS group_members (
        group_id     INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
        user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        display_name TEXT NOT NULL,
        joined_at_ms INTEGER NOT NULL,
        PRIMARY KEY (group_id, user_id)
    )",
    // Resumo de cada corrida (sem percurso/GPS). `local_date` é a data no fuso de quem correu.
    "CREATE TABLE IF NOT EXISTS runs (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        started_at_ms INTEGER NOT NULL,
        local_date    TEXT NOT NULL,
        distance_m    REAL NOT NULL,
        duration_ms   INTEGER NOT NULL,
        UNIQUE (user_id, started_at_ms)
    )",
    "CREATE INDEX IF NOT EXISTS runs_user_date ON runs (user_id, local_date)",
];

/// Colunas criadas depois da primeira versão: (tabela, coluna, definição).
const ADDED_COLUMNS: &[(&str, &str, &str)] = &[
    // A meta em grupo aceita pedaladas além de corridas?
    ("groups", "includes_bike", "INTEGER NOT NULL DEFAULT 0"),
    // Tipo da atividade: 'run' (corrida) ou 'bike' (pedalada).
    ("runs", "kind", "TEXT NOT NULL DEFAULT 'run'"),
];

// ---------- utilitários de leitura ----------

/// Converte uma linha do resultado em um valor do Rust.
pub trait FromRow: Sized {
    fn from_row(row: &Row) -> Result<Self, ApiError>;
}

/// A primeira linha do resultado, se houver.
pub async fn first<T: FromRow>(mut rows: Rows) -> Result<Option<T>, ApiError> {
    match rows.next().await? {
        Some(row) => Ok(Some(T::from_row(&row)?)),
        None => Ok(None),
    }
}

/// Exatamente uma linha (consultas que sempre devolvem algo, como `COUNT(*)`).
pub async fn one<T: FromRow>(rows: Rows) -> Result<T, ApiError> {
    first(rows)
        .await?
        .ok_or_else(|| ApiError::Internal("consulta sem resultado".into()))
}

/// Todas as linhas do resultado.
pub async fn all<T: FromRow>(mut rows: Rows) -> Result<Vec<T>, ApiError> {
    let mut out = Vec::new();
    while let Some(row) = rows.next().await? {
        out.push(T::from_row(&row)?);
    }
    Ok(out)
}

/// Lê a coluna `idx` convertendo para `T`. Usa conversões próprias porque as da libsql
/// não são públicas e entram em pânico se o tipo da coluna não for o esperado.
pub fn get<T: FromSql>(row: &Row, idx: i32) -> Result<T, ApiError> {
    T::from_sql(row.get_value(idx)?)
        .ok_or_else(|| ApiError::Internal(format!("coluna {idx} com tipo inesperado")))
}

/// Conversão de um valor do SQLite para um tipo do Rust.
pub trait FromSql: Sized {
    fn from_sql(value: Value) -> Option<Self>;
}

impl FromSql for i64 {
    fn from_sql(value: Value) -> Option<Self> {
        match value {
            Value::Integer(i) => Some(i),
            _ => None,
        }
    }
}

impl FromSql for f64 {
    fn from_sql(value: Value) -> Option<Self> {
        match value {
            Value::Real(f) => Some(f),
            Value::Integer(i) => Some(i as f64),
            _ => None,
        }
    }
}

impl FromSql for bool {
    fn from_sql(value: Value) -> Option<Self> {
        i64::from_sql(value).map(|i| i != 0)
    }
}

impl FromSql for String {
    fn from_sql(value: Value) -> Option<Self> {
        match value {
            Value::Text(s) => Some(s),
            _ => None,
        }
    }
}

impl<T: FromSql> FromSql for Option<T> {
    fn from_sql(value: Value) -> Option<Self> {
        match value {
            Value::Null => Some(None),
            other => T::from_sql(other).map(Some),
        }
    }
}

/// Uma única coluna (ex.: `SELECT id ...`).
pub struct Col<T>(pub T);

impl<T: FromSql> FromRow for Col<T> {
    fn from_row(row: &Row) -> Result<Self, ApiError> {
        Ok(Col(get(row, 0)?))
    }
}

/// Duas colunas.
impl<A: FromSql, B: FromSql> FromRow for (A, B) {
    fn from_row(row: &Row) -> Result<Self, ApiError> {
        Ok((get(row, 0)?, get(row, 1)?))
    }
}
