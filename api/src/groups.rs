//! Metas coletivas ("juntos") e resumos de corrida.
//!
//! - Um grupo tem até [`MAX_MEMBERS`] pessoas, um período (semana ou mês) e um alvo
//!   (distância total ou número de corridas). A soma de todos precisa bater o alvo.
//! - Os membros entram por um código de convite de 6 letras.
//! - O app envia só o RESUMO de cada corrida (data, distância, duração), nunca o percurso.
//! - Só contam as corridas feitas depois de a pessoa entrar no grupo.
//! - Datas: o app manda a data local de cada corrida (`local_date`) e a data local de "hoje"
//!   ao pedir o progresso. Assim a semana (domingo a sábado) e o mês seguem o fuso de cada um.

use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};
use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

use crate::{auth::AuthUser, error::ApiError, AppState};

/// Consulta base de um grupo visto por um membro (`me`). Macro para dar `concat!` em SQL estático.
macro_rules! group_select {
    () => {
        "SELECT g.id, g.name, g.period, g.target_kind, g.target_value, g.invite_code,
        (SELECT COUNT(*) FROM group_members c WHERE c.group_id = g.id) AS member_count,
        me.joined_at_ms
     FROM groups g
     JOIN group_members me ON me.group_id = g.id"
    };
}

pub const MAX_MEMBERS: i64 = 5;
const MAX_NAME_LEN: usize = 40;
const MAX_RUNS_PER_UPLOAD: usize = 200;
const INVITE_ALPHABET: &[u8] = b"ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sem 0/O, 1/I/L
const INVITE_LEN: usize = 6;

// ---------- tipos ----------

#[derive(Deserialize, Serialize, Debug, Clone, Copy, PartialEq, sqlx::Type)]
#[serde(rename_all = "lowercase")]
#[sqlx(rename_all = "lowercase")]
pub enum Period {
    Week,
    Month,
}

#[derive(Deserialize, Serialize, Debug, Clone, Copy, PartialEq, sqlx::Type)]
#[serde(rename_all = "lowercase")]
#[sqlx(rename_all = "lowercase")]
pub enum TargetKind {
    /// Soma da distância, em metros.
    Distance,
    /// Número de corridas.
    Runs,
}

#[derive(Deserialize)]
pub struct CreateGroup {
    pub name: String,
    pub period: Period,
    pub target_kind: TargetKind,
    /// Metros (distance) ou quantidade de corridas (runs).
    pub target_value: f64,
    /// Como você aparece para o grupo (o nickname do perfil).
    pub display_name: String,
}

#[derive(Deserialize)]
pub struct JoinGroup {
    pub code: String,
    pub display_name: String,
}

#[derive(Serialize, Deserialize, Debug, sqlx::FromRow)]
pub struct GroupSummary {
    pub id: i64,
    pub name: String,
    pub period: Period,
    pub target_kind: TargetKind,
    pub target_value: f64,
    pub invite_code: String,
    pub member_count: i64,
    /// Quando VOCÊ entrou (ms desde 1970): corridas anteriores não contam.
    pub joined_at_ms: i64,
}

#[derive(Serialize, Deserialize, Debug, sqlx::FromRow)]
pub struct MemberProgress {
    pub user_id: i64,
    pub display_name: String,
    pub distance_m: f64,
    pub run_count: i64,
    pub is_me: bool,
}

#[derive(Serialize, Deserialize, Debug, sqlx::FromRow)]
pub struct FeedItem {
    pub display_name: String,
    pub is_me: bool,
    pub local_date: String,
    pub started_at_ms: i64,
    pub distance_m: f64,
    pub duration_ms: i64,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct GroupProgress {
    pub group: GroupSummary,
    /// Primeiro e último dia do período atual (AAAA-MM-DD, inclusive).
    pub period_start: String,
    pub period_end: String,
    /// Soma do grupo na mesma unidade do alvo (metros ou corridas).
    pub total: f64,
    pub completed: bool,
    pub members: Vec<MemberProgress>,
    /// Últimas corridas do grupo no período, da mais recente para a mais antiga.
    pub feed: Vec<FeedItem>,
}

#[derive(Deserialize)]
pub struct ProgressQuery {
    /// "Hoje" no fuso do aparelho (AAAA-MM-DD).
    pub date: String,
}

#[derive(Deserialize)]
pub struct RunUpload {
    pub started_at_ms: i64,
    pub local_date: String,
    pub distance_m: f64,
    pub duration_ms: i64,
}

#[derive(Deserialize)]
pub struct RunsUpload {
    pub runs: Vec<RunUpload>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct RunsUploaded {
    /// `started_at_ms` de todas as corridas que o servidor já tem (novas ou repetidas).
    pub accepted: Vec<i64>,
}

// ---------- rotas: grupos ----------

/// `POST /groups` — cria a meta coletiva; quem cria já entra nela.
pub async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    Json(body): Json<CreateGroup>,
) -> Result<(StatusCode, Json<GroupSummary>), ApiError> {
    let name = clean_name(&body.name, "nome da meta")?;
    let display_name = clean_name(&body.display_name, "seu nome")?;
    validate_target(body.target_kind, body.target_value)?;

    let mut tx = state.db.begin().await?;
    let mut group_id = None;
    // Código aleatório; em caso (raro) de repetição, tenta outro.
    for _ in 0..5 {
        let code = new_invite_code()?;
        let inserted: Result<(i64,), sqlx::Error> = sqlx::query_as(
            "INSERT INTO groups (name, period, target_kind, target_value, invite_code, created_by)
             VALUES (?, ?, ?, ?, ?, ?) RETURNING id",
        )
        .bind(&name)
        .bind(body.period)
        .bind(body.target_kind)
        .bind(body.target_value)
        .bind(&code)
        .bind(user.id)
        .fetch_one(&mut *tx)
        .await;
        match inserted {
            Ok((id,)) => {
                group_id = Some(id);
                break;
            }
            Err(sqlx::Error::Database(e)) if e.is_unique_violation() => continue,
            Err(e) => return Err(e.into()),
        }
    }
    let group_id = group_id.ok_or_else(|| ApiError::Internal("não foi possível gerar um código".into()))?;

    sqlx::query("INSERT INTO group_members (group_id, user_id, display_name, joined_at_ms) VALUES (?, ?, ?, ?)")
        .bind(group_id)
        .bind(user.id)
        .bind(&display_name)
        .bind(now_ms())
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;

    let group = find_group(&state.db, group_id, user.id).await?.ok_or(ApiError::NotFound)?;
    Ok((StatusCode::CREATED, Json(group)))
}

/// `POST /groups/join` — entra pelo código. Se já for membro, só atualiza o nome exibido.
pub async fn join(
    State(state): State<AppState>,
    user: AuthUser,
    Json(body): Json<JoinGroup>,
) -> Result<Json<GroupSummary>, ApiError> {
    let code = body.code.trim().to_uppercase();
    let display_name = clean_name(&body.display_name, "seu nome")?;

    let mut tx = state.db.begin().await?;
    let group: Option<(i64,)> = sqlx::query_as("SELECT id FROM groups WHERE invite_code = ?")
        .bind(&code)
        .fetch_optional(&mut *tx)
        .await?;
    let (group_id,) = group.ok_or_else(|| ApiError::BadRequest("código de convite não encontrado".into()))?;

    let already: Option<(i64,)> =
        sqlx::query_as("SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?")
            .bind(group_id)
            .bind(user.id)
            .fetch_optional(&mut *tx)
            .await?;

    if already.is_some() {
        sqlx::query("UPDATE group_members SET display_name = ? WHERE group_id = ? AND user_id = ?")
            .bind(&display_name)
            .bind(group_id)
            .bind(user.id)
            .execute(&mut *tx)
            .await?;
    } else {
        let (count,): (i64,) = sqlx::query_as("SELECT COUNT(*) FROM group_members WHERE group_id = ?")
            .bind(group_id)
            .fetch_one(&mut *tx)
            .await?;
        if count >= MAX_MEMBERS {
            return Err(ApiError::Conflict(format!("essa meta já tem {MAX_MEMBERS} pessoas")));
        }
        sqlx::query("INSERT INTO group_members (group_id, user_id, display_name, joined_at_ms) VALUES (?, ?, ?, ?)")
            .bind(group_id)
            .bind(user.id)
            .bind(&display_name)
            .bind(now_ms())
            .execute(&mut *tx)
            .await?;
    }
    tx.commit().await?;

    let group = find_group(&state.db, group_id, user.id).await?.ok_or(ApiError::NotFound)?;
    Ok(Json(group))
}

/// `GET /groups` — metas de que participo.
pub async fn list(State(state): State<AppState>, user: AuthUser) -> Result<Json<Vec<GroupSummary>>, ApiError> {
    let groups = sqlx::query_as(concat!(group_select!(), " WHERE me.user_id = ? ORDER BY g.id DESC"))
        .bind(user.id)
        .fetch_all(&state.db)
        .await?;
    Ok(Json(groups))
}

/// `GET /groups/{id}?date=AAAA-MM-DD` — progresso do período que contém `date`.
pub async fn progress(
    State(state): State<AppState>,
    user: AuthUser,
    Path(group_id): Path<i64>,
    Query(query): Query<ProgressQuery>,
) -> Result<Json<GroupProgress>, ApiError> {
    let group = find_group(&state.db, group_id, user.id).await?.ok_or(ApiError::NotFound)?;
    let (period_start, period_end) = period_bounds(&state.db, group.period, &query.date).await?;

    let members: Vec<MemberProgress> = sqlx::query_as(
        "SELECT m.user_id, m.display_name,
                COALESCE(SUM(r.distance_m), 0.0) AS distance_m,
                COUNT(r.id) AS run_count,
                m.user_id = ?1 AS is_me
         FROM group_members m
         LEFT JOIN runs r ON r.user_id = m.user_id
                         AND r.local_date BETWEEN ?2 AND ?3
                         AND r.started_at_ms >= m.joined_at_ms
         WHERE m.group_id = ?4
         GROUP BY m.user_id
         ORDER BY m.joined_at_ms",
    )
    .bind(user.id)
    .bind(&period_start)
    .bind(&period_end)
    .bind(group_id)
    .fetch_all(&state.db)
    .await?;

    let feed: Vec<FeedItem> = sqlx::query_as(
        "SELECT m.display_name, m.user_id = ?1 AS is_me, r.local_date, r.started_at_ms, r.distance_m, r.duration_ms
         FROM runs r
         JOIN group_members m ON m.user_id = r.user_id AND m.group_id = ?4
         WHERE r.local_date BETWEEN ?2 AND ?3 AND r.started_at_ms >= m.joined_at_ms
         ORDER BY r.started_at_ms DESC
         LIMIT 20",
    )
    .bind(user.id)
    .bind(&period_start)
    .bind(&period_end)
    .bind(group_id)
    .fetch_all(&state.db)
    .await?;

    let total = match group.target_kind {
        TargetKind::Distance => members.iter().map(|m| m.distance_m).sum(),
        TargetKind::Runs => members.iter().map(|m| m.run_count as f64).sum(),
    };
    let completed = total >= group.target_value;

    Ok(Json(GroupProgress { group, period_start, period_end, total, completed, members, feed }))
}

/// `DELETE /groups/{id}/membership` — sai da meta. Se ninguém sobrar, a meta é apagada.
pub async fn leave(
    State(state): State<AppState>,
    user: AuthUser,
    Path(group_id): Path<i64>,
) -> Result<StatusCode, ApiError> {
    let mut tx = state.db.begin().await?;
    let removed = sqlx::query("DELETE FROM group_members WHERE group_id = ? AND user_id = ?")
        .bind(group_id)
        .bind(user.id)
        .execute(&mut *tx)
        .await?;
    if removed.rows_affected() == 0 {
        return Err(ApiError::NotFound);
    }
    sqlx::query("DELETE FROM groups WHERE id = ? AND NOT EXISTS (SELECT 1 FROM group_members WHERE group_id = ?)")
        .bind(group_id)
        .bind(group_id)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(StatusCode::NO_CONTENT)
}

// ---------- rotas: corridas ----------

/// `POST /runs` — recebe resumos de corridas (em lote, para a fila offline do app).
/// Repetir uma corrida já enviada não duplica (chave: usuário + início da corrida).
pub async fn upload_runs(
    State(state): State<AppState>,
    user: AuthUser,
    Json(body): Json<RunsUpload>,
) -> Result<Json<RunsUploaded>, ApiError> {
    if body.runs.len() > MAX_RUNS_PER_UPLOAD {
        return Err(ApiError::BadRequest(format!("envie no máximo {MAX_RUNS_PER_UPLOAD} corridas por vez")));
    }
    for run in &body.runs {
        validate_run(&state.db, run).await?;
    }

    let mut tx = state.db.begin().await?;
    let mut accepted = Vec::with_capacity(body.runs.len());
    for run in &body.runs {
        sqlx::query(
            "INSERT INTO runs (user_id, started_at_ms, local_date, distance_m, duration_ms)
             VALUES (?, ?, ?, ?, ?)
             ON CONFLICT (user_id, started_at_ms) DO NOTHING",
        )
        .bind(user.id)
        .bind(run.started_at_ms)
        .bind(&run.local_date)
        .bind(run.distance_m)
        .bind(run.duration_ms)
        .execute(&mut *tx)
        .await?;
        accepted.push(run.started_at_ms);
    }
    tx.commit().await?;
    Ok(Json(RunsUploaded { accepted }))
}

/// `DELETE /runs/{started_at_ms}` — a corrida foi apagada no aparelho.
pub async fn delete_run(
    State(state): State<AppState>,
    user: AuthUser,
    Path(started_at_ms): Path<i64>,
) -> Result<StatusCode, ApiError> {
    sqlx::query("DELETE FROM runs WHERE user_id = ? AND started_at_ms = ?")
        .bind(user.id)
        .bind(started_at_ms)
        .execute(&state.db)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `DELETE /runs` — o histórico inteiro foi apagado no aparelho.
pub async fn delete_all_runs(State(state): State<AppState>, user: AuthUser) -> Result<StatusCode, ApiError> {
    sqlx::query("DELETE FROM runs WHERE user_id = ?")
        .bind(user.id)
        .execute(&state.db)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

// ---------- utilitários ----------

/// O grupo, se `user_id` for membro (para quem não é, ele "não existe").
async fn find_group(db: &SqlitePool, group_id: i64, user_id: i64) -> Result<Option<GroupSummary>, ApiError> {
    Ok(sqlx::query_as(concat!(group_select!(), " WHERE g.id = ? AND me.user_id = ?"))
        .bind(group_id)
        .bind(user_id)
        .fetch_optional(db)
        .await?)
}

/// Primeiro e último dia do período que contém `date`. Semana de domingo a sábado.
async fn period_bounds(db: &SqlitePool, period: Period, date: &str) -> Result<(String, String), ApiError> {
    validate_date(db, date).await?;
    let sql = match period {
        Period::Week => {
            "SELECT date(?1, '-' || strftime('%w', ?1) || ' days'),
                    date(?1, '-' || strftime('%w', ?1) || ' days', '+6 days')"
        }
        Period::Month => "SELECT date(?1, 'start of month'), date(?1, 'start of month', '+1 month', '-1 day')",
    };
    Ok(sqlx::query_as(sql).bind(date).fetch_one(db).await?)
}

/// Aceita só datas reais no formato AAAA-MM-DD (o próprio SQLite confere).
async fn validate_date(db: &SqlitePool, date: &str) -> Result<(), ApiError> {
    let (normalized,): (Option<String>,) = sqlx::query_as("SELECT date(?)").bind(date).fetch_one(db).await?;
    if date.len() == 10 && normalized.as_deref() == Some(date) {
        Ok(())
    } else {
        Err(ApiError::BadRequest("data inválida (use AAAA-MM-DD)".into()))
    }
}


async fn validate_run(db: &SqlitePool, run: &RunUpload) -> Result<(), ApiError> {
    validate_date(db, &run.local_date).await?;
    let plausible = run.distance_m.is_finite()
        && (0.0..=500_000.0).contains(&run.distance_m)
        && (0..=48 * 3_600_000).contains(&run.duration_ms)
        && run.started_at_ms > 0
        && run.started_at_ms <= now_ms() + 86_400_000;
    if plausible {
        Ok(())
    } else {
        Err(ApiError::BadRequest("corrida com valores inválidos".into()))
    }
}

fn validate_target(kind: TargetKind, value: f64) -> Result<(), ApiError> {
    let ok = value.is_finite()
        && match kind {
            TargetKind::Distance => (1_000.0..=10_000_000.0).contains(&value),
            TargetKind::Runs => (1.0..=200.0).contains(&value) && value.fract() == 0.0,
        };
    if ok {
        Ok(())
    } else {
        Err(ApiError::BadRequest(match kind {
            TargetKind::Distance => "o alvo precisa ficar entre 1 e 10.000 km".into(),
            TargetKind::Runs => "o alvo precisa ser um número inteiro de 1 a 200 corridas".into(),
        }))
    }
}

fn clean_name(raw: &str, field: &str) -> Result<String, ApiError> {
    let name = raw.trim();
    if name.is_empty() {
        return Err(ApiError::BadRequest(format!("informe {field}")));
    }
    Ok(name.chars().take(MAX_NAME_LEN).collect())
}

fn new_invite_code() -> Result<String, ApiError> {
    let mut bytes = [0u8; INVITE_LEN];
    getrandom::fill(&mut bytes).map_err(|e| ApiError::Internal(e.to_string()))?;
    Ok(bytes
        .iter()
        .map(|b| INVITE_ALPHABET[*b as usize % INVITE_ALPHABET.len()] as char)
        .collect())
}

fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .expect("relógio antes de 1970")
        .as_millis() as i64
}
