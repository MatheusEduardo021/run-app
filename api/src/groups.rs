//! Metas coletivas ("juntos") e resumos de corrida.
//!
//! - Um grupo tem até [`MAX_MEMBERS`] pessoas, um período (semana ou mês) e um alvo
//!   (distância total ou número de corridas). A soma de todos precisa bater o alvo.
//! - Os membros entram por um código de convite de 6 letras.
//! - O app envia só o RESUMO de cada corrida (data, distância, duração), nunca o percurso.
//! - Cada atividade é uma corrida ou uma pedalada; a meta diz se aceita pedaladas (`includes_bike`).
//! - Só contam as corridas feitas depois de a pessoa entrar no grupo.
//! - Datas: o app manda a data local de cada corrida (`local_date`) e a data local de "hoje"
//!   ao pedir o progresso. Assim a semana (domingo a sábado) e o mês seguem o fuso de cada um.

use axum::{
    Json,
    extract::{Path, Query, State},
    http::StatusCode,
};
use libsql::{Connection, Row, TransactionBehavior, params};
use serde::{Deserialize, Serialize};

use crate::{
    AppState,
    auth::AuthUser,
    db::{self, Col, FromRow},
    error::ApiError,
};

/// Consulta base de um grupo visto por um membro (`me`). Macro para dar `concat!` em SQL estático.
macro_rules! group_select {
    () => {
        "SELECT g.id, g.name, g.period, g.target_kind, g.target_value, g.invite_code,
        (SELECT COUNT(*) FROM group_members c WHERE c.group_id = g.id) AS member_count,
        me.joined_at_ms, g.includes_bike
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

#[derive(Deserialize, Serialize, Debug, Clone, Copy, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Period {
    Week,
    Month,
}

#[derive(Deserialize, Serialize, Debug, Clone, Copy, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum TargetKind {
    /// Soma da distância, em metros.
    Distance,
    /// Número de corridas.
    Runs,
}

impl Period {
    fn as_str(self) -> &'static str {
        match self {
            Period::Week => "week",
            Period::Month => "month",
        }
    }

    fn parse(s: &str) -> Result<Self, ApiError> {
        match s {
            "week" => Ok(Period::Week),
            "month" => Ok(Period::Month),
            _ => Err(ApiError::Internal(format!(
                "período desconhecido no banco: {s}"
            ))),
        }
    }
}

impl TargetKind {
    fn as_str(self) -> &'static str {
        match self {
            TargetKind::Distance => "distance",
            TargetKind::Runs => "runs",
        }
    }

    fn parse(s: &str) -> Result<Self, ApiError> {
        match s {
            "distance" => Ok(TargetKind::Distance),
            "runs" => Ok(TargetKind::Runs),
            _ => Err(ApiError::Internal(format!(
                "tipo de alvo desconhecido no banco: {s}"
            ))),
        }
    }
}

/// Tipo da atividade. Apps antigos não mandam o campo: vale como corrida.
#[derive(Deserialize, Serialize, Debug, Clone, Copy, PartialEq, Default)]
#[serde(rename_all = "lowercase")]
pub enum ActivityKind {
    #[default]
    Run,
    Bike,
}

impl ActivityKind {
    fn as_str(self) -> &'static str {
        match self {
            Self::Run => "run",
            Self::Bike => "bike",
        }
    }

    fn parse(s: &str) -> Result<Self, ApiError> {
        match s {
            "run" => Ok(Self::Run),
            "bike" => Ok(Self::Bike),
            other => Err(ApiError::Internal(format!(
                "tipo de atividade inválido: {other}"
            ))),
        }
    }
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
    /// Pedaladas também contam? (padrão: só corridas)
    #[serde(default)]
    pub includes_bike: bool,
}

#[derive(Deserialize)]
pub struct JoinGroup {
    pub code: String,
    pub display_name: String,
}

#[derive(Serialize, Deserialize, Debug)]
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
    /// Pedaladas também contam para esta meta.
    pub includes_bike: bool,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct MemberProgress {
    pub user_id: i64,
    pub display_name: String,
    pub distance_m: f64,
    pub run_count: i64,
    pub is_me: bool,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct FeedItem {
    pub display_name: String,
    pub is_me: bool,
    pub local_date: String,
    pub started_at_ms: i64,
    pub distance_m: f64,
    pub duration_ms: i64,
    pub kind: ActivityKind,
}

impl FromRow for GroupSummary {
    fn from_row(row: &Row) -> Result<Self, ApiError> {
        Ok(Self {
            id: db::get(row, 0)?,
            name: db::get(row, 1)?,
            period: Period::parse(&db::get::<String>(row, 2)?)?,
            target_kind: TargetKind::parse(&db::get::<String>(row, 3)?)?,
            target_value: db::get(row, 4)?,
            invite_code: db::get(row, 5)?,
            member_count: db::get(row, 6)?,
            joined_at_ms: db::get(row, 7)?,
            includes_bike: db::get::<bool>(row, 8)?,
        })
    }
}

impl FromRow for MemberProgress {
    fn from_row(row: &Row) -> Result<Self, ApiError> {
        Ok(Self {
            user_id: db::get(row, 0)?,
            display_name: db::get(row, 1)?,
            distance_m: db::get(row, 2)?,
            run_count: db::get(row, 3)?,
            is_me: db::get::<bool>(row, 4)?,
        })
    }
}

impl FromRow for FeedItem {
    fn from_row(row: &Row) -> Result<Self, ApiError> {
        Ok(Self {
            display_name: db::get(row, 0)?,
            is_me: db::get::<bool>(row, 1)?,
            local_date: db::get(row, 2)?,
            started_at_ms: db::get(row, 3)?,
            distance_m: db::get(row, 4)?,
            duration_ms: db::get(row, 5)?,
            kind: ActivityKind::parse(&db::get::<String>(row, 6)?)?,
        })
    }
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
    #[serde(default)]
    pub kind: ActivityKind,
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

    let conn = state.db.conn().await?;
    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .await?;
    let mut group_id = None;
    // Código aleatório; se (raramente) já existir, o INSERT não faz nada e tentamos outro.
    for _ in 0..5 {
        let code = new_invite_code()?;
        let rows = tx
            .query(
                "INSERT INTO groups (name, period, target_kind, target_value, invite_code, created_by, includes_bike)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
                 ON CONFLICT (invite_code) DO NOTHING
                 RETURNING id",
                params![
                    name.as_str(),
                    body.period.as_str(),
                    body.target_kind.as_str(),
                    body.target_value,
                    code,
                    user.id,
                    body.includes_bike
                ],
            )
            .await?;
        if let Some(Col(id)) = db::first::<Col<i64>>(rows).await? {
            group_id = Some(id);
            break;
        }
    }
    let group_id =
        group_id.ok_or_else(|| ApiError::Internal("não foi possível gerar um código".into()))?;

    tx.execute(
        "INSERT INTO group_members (group_id, user_id, display_name, joined_at_ms) VALUES (?1, ?2, ?3, ?4)",
        params![group_id, user.id, display_name, now_ms()],
    )
    .await?;
    tx.commit().await?;

    let group = find_group(&conn, group_id, user.id)
        .await?
        .ok_or(ApiError::NotFound)?;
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

    let conn = state.db.conn().await?;
    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .await?;
    let rows = tx
        .query(
            "SELECT id FROM groups WHERE invite_code = ?1",
            params![code],
        )
        .await?;
    let Col(group_id): Col<i64> = db::first(rows)
        .await?
        .ok_or_else(|| ApiError::BadRequest("código de convite não encontrado".into()))?;

    let rows = tx
        .query(
            "SELECT 1 FROM group_members WHERE group_id = ?1 AND user_id = ?2",
            params![group_id, user.id],
        )
        .await?;
    let already: Option<Col<i64>> = db::first(rows).await?;

    if already.is_some() {
        tx.execute(
            "UPDATE group_members SET display_name = ?1 WHERE group_id = ?2 AND user_id = ?3",
            params![display_name, group_id, user.id],
        )
        .await?;
    } else {
        let rows = tx
            .query(
                "SELECT COUNT(*) FROM group_members WHERE group_id = ?1",
                params![group_id],
            )
            .await?;
        let Col(count): Col<i64> = db::one(rows).await?;
        if count >= MAX_MEMBERS {
            return Err(ApiError::Conflict(format!(
                "essa meta já tem {MAX_MEMBERS} pessoas"
            )));
        }
        tx.execute(
            "INSERT INTO group_members (group_id, user_id, display_name, joined_at_ms) VALUES (?1, ?2, ?3, ?4)",
            params![group_id, user.id, display_name, now_ms()],
        )
        .await?;
    }
    tx.commit().await?;

    let group = find_group(&conn, group_id, user.id)
        .await?
        .ok_or(ApiError::NotFound)?;
    Ok(Json(group))
}

/// `GET /groups` — metas de que participo.
pub async fn list(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Vec<GroupSummary>>, ApiError> {
    let rows = state
        .db
        .conn()
        .await?
        .query(
            concat!(group_select!(), " WHERE me.user_id = ?1 ORDER BY g.id DESC"),
            params![user.id],
        )
        .await?;
    Ok(Json(db::all(rows).await?))
}

/// `GET /groups/{id}?date=AAAA-MM-DD` — progresso do período que contém `date`.
pub async fn progress(
    State(state): State<AppState>,
    user: AuthUser,
    Path(group_id): Path<i64>,
    Query(query): Query<ProgressQuery>,
) -> Result<Json<GroupProgress>, ApiError> {
    let conn = state.db.conn().await?;
    let group = find_group(&conn, group_id, user.id)
        .await?
        .ok_or(ApiError::NotFound)?;
    let (period_start, period_end) = period_bounds(&conn, group.period, &query.date).await?;

    let rows = conn
        .query(
            "SELECT m.user_id, m.display_name,
                COALESCE(SUM(r.distance_m), 0.0) AS distance_m,
                COUNT(r.id) AS run_count,
                m.user_id = ?1 AS is_me
         FROM group_members m
         LEFT JOIN runs r ON r.user_id = m.user_id
                         AND r.local_date BETWEEN ?2 AND ?3
                         AND r.started_at_ms >= m.joined_at_ms
                         AND (r.kind = 'run' OR ?5)
         WHERE m.group_id = ?4
         GROUP BY m.user_id
         ORDER BY m.joined_at_ms",
            params![
                user.id,
                period_start.as_str(),
                period_end.as_str(),
                group_id,
                group.includes_bike
            ],
        )
        .await?;
    let members: Vec<MemberProgress> = db::all(rows).await?;

    let rows = conn
        .query(
        "SELECT m.display_name, m.user_id = ?1 AS is_me, r.local_date, r.started_at_ms, r.distance_m, r.duration_ms, r.kind
         FROM runs r
         JOIN group_members m ON m.user_id = r.user_id AND m.group_id = ?4
         WHERE r.local_date BETWEEN ?2 AND ?3 AND r.started_at_ms >= m.joined_at_ms
           AND (r.kind = 'run' OR ?5)
         ORDER BY r.started_at_ms DESC
         LIMIT 20",
            params![
                user.id,
                period_start.as_str(),
                period_end.as_str(),
                group_id,
                group.includes_bike
            ],
        )
        .await?;
    let feed: Vec<FeedItem> = db::all(rows).await?;

    let total = match group.target_kind {
        TargetKind::Distance => members.iter().map(|m| m.distance_m).sum(),
        TargetKind::Runs => members.iter().map(|m| m.run_count as f64).sum(),
    };
    let completed = total >= group.target_value;

    Ok(Json(GroupProgress {
        group,
        period_start,
        period_end,
        total,
        completed,
        members,
        feed,
    }))
}

/// `DELETE /groups/{id}/membership` — sai da meta. Se ninguém sobrar, a meta é apagada.
pub async fn leave(
    State(state): State<AppState>,
    user: AuthUser,
    Path(group_id): Path<i64>,
) -> Result<StatusCode, ApiError> {
    let conn = state.db.conn().await?;
    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .await?;
    let removed = tx
        .execute(
            "DELETE FROM group_members WHERE group_id = ?1 AND user_id = ?2",
            params![group_id, user.id],
        )
        .await?;
    if removed == 0 {
        return Err(ApiError::NotFound);
    }
    tx.execute(
        "DELETE FROM groups WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM group_members WHERE group_id = ?1)",
        params![group_id],
    )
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
        return Err(ApiError::BadRequest(format!(
            "envie no máximo {MAX_RUNS_PER_UPLOAD} corridas por vez"
        )));
    }
    for run in &body.runs {
        validate_run(run)?;
    }

    let conn = state.db.conn().await?;
    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .await?;
    let mut accepted = Vec::with_capacity(body.runs.len());
    for run in &body.runs {
        tx.execute(
            "INSERT INTO runs (user_id, started_at_ms, local_date, distance_m, duration_ms, kind)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT (user_id, started_at_ms) DO NOTHING",
            params![
                user.id,
                run.started_at_ms,
                run.local_date.as_str(),
                run.distance_m,
                run.duration_ms,
                run.kind.as_str()
            ],
        )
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
    state
        .db
        .conn()
        .await?
        .execute(
            "DELETE FROM runs WHERE user_id = ?1 AND started_at_ms = ?2",
            params![user.id, started_at_ms],
        )
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `DELETE /runs` — o histórico inteiro foi apagado no aparelho.
pub async fn delete_all_runs(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<StatusCode, ApiError> {
    state
        .db
        .conn()
        .await?
        .execute("DELETE FROM runs WHERE user_id = ?1", params![user.id])
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

// ---------- utilitários ----------

/// O grupo, se `user_id` for membro (para quem não é, ele "não existe").
async fn find_group(
    conn: &Connection,
    group_id: i64,
    user_id: i64,
) -> Result<Option<GroupSummary>, ApiError> {
    let rows = conn
        .query(
            concat!(group_select!(), " WHERE g.id = ?1 AND me.user_id = ?2"),
            params![group_id, user_id],
        )
        .await?;
    db::first(rows).await
}

/// Primeiro e último dia do período que contém `date`. Semana de domingo a sábado.
async fn period_bounds(
    conn: &Connection,
    period: Period,
    date: &str,
) -> Result<(String, String), ApiError> {
    validate_date(date)?;
    let sql = match period {
        Period::Week => {
            "SELECT date(?1, '-' || strftime('%w', ?1) || ' days'),
                    date(?1, '-' || strftime('%w', ?1) || ' days', '+6 days')"
        }
        Period::Month => {
            "SELECT date(?1, 'start of month'), date(?1, 'start of month', '+1 month', '-1 day')"
        }
    };
    let rows = conn.query(sql, params![date]).await?;
    db::one(rows).await
}

/// Aceita só datas reais no formato AAAA-MM-DD (de 2000 a 2999).
/// Conferido aqui, sem ir ao banco: com o Turso cada consulta é uma ida à rede.
fn validate_date(date: &str) -> Result<(), ApiError> {
    if is_valid_date(date) {
        Ok(())
    } else {
        Err(ApiError::BadRequest(
            "data inválida (use AAAA-MM-DD)".into(),
        ))
    }
}

fn is_valid_date(date: &str) -> bool {
    let b = date.as_bytes();
    if b.len() != 10 || b[4] != b'-' || b[7] != b'-' {
        return false;
    }
    let num = |s: &str| {
        s.bytes()
            .all(|c| c.is_ascii_digit())
            .then(|| s.parse::<u32>().ok())
            .flatten()
    };
    let (Some(year), Some(month), Some(day)) =
        (num(&date[0..4]), num(&date[5..7]), num(&date[8..10]))
    else {
        return false;
    };
    let leap = (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
    let days_in_month = match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 if leap => 29,
        2 => 28,
        _ => return false,
    };
    (2000..=2999).contains(&year) && (1..=days_in_month).contains(&day)
}

fn validate_run(run: &RunUpload) -> Result<(), ApiError> {
    validate_date(&run.local_date)?;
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
