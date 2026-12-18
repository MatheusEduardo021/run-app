//! Cadastro, login (senha, Google, Apple) e verificação de token.
//!
//! - Senhas são guardadas com Argon2id (salt aleatório por usuário).
//! - Todo login bem-sucedido devolve um JWT HS256 da própria API, com validade de `TOKEN_TTL_SECS`.
//! - Rotas protegidas recebem `Authorization: Bearer <token>` via o extrator [`AuthUser`].

use std::{
    sync::LazyLock,
    time::{SystemTime, UNIX_EPOCH},
};

use argon2::{
    Argon2,
    password_hash::{PasswordHasher, PasswordVerifier},
};
use axum::{
    Json,
    extract::{FromRequestParts, State},
    http::{StatusCode, header::AUTHORIZATION, request::Parts},
};
use jsonwebtoken::{Algorithm, DecodingKey, EncodingKey, Header, Validation, decode, encode};
use libsql::{Row, TransactionBehavior, params};
use serde::{Deserialize, Serialize};

use crate::{
    AppState,
    db::{self, Col, Db, FromRow},
    error::ApiError,
    social::{IdentityClaims, Provider},
};

pub const TOKEN_TTL_SECS: u64 = 60 * 60 * 24 * 7; // 7 dias
const MIN_PASSWORD_LEN: usize = 8;
const MAX_PASSWORD_LEN: usize = 128;
const MAX_NAME_LEN: usize = 80;

/// Chaves para assinar e validar os tokens da API.
pub struct JwtKeys {
    encoding: EncodingKey,
    decoding: DecodingKey,
}

impl JwtKeys {
    pub fn new(secret: &[u8]) -> Self {
        Self {
            encoding: EncodingKey::from_secret(secret).expect("segredo JWT vazio"),
            decoding: DecodingKey::from_secret(secret).expect("segredo JWT vazio"),
        }
    }
}

#[derive(Debug, Serialize, Deserialize)]
struct Claims {
    /// id do usuário
    sub: String,
    iat: u64,
    exp: u64,
}

#[derive(Deserialize)]
pub struct Credentials {
    pub email: String,
    pub password: String,
}

#[derive(Deserialize)]
pub struct GoogleLogin {
    pub id_token: String,
}

#[derive(Deserialize)]
pub struct AppleLogin {
    pub identity_token: String,
    /// A Apple só entrega o nome no primeiro login, e fora do token: o app o repassa aqui.
    pub name: Option<String>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct UserResponse {
    pub id: i64,
    pub email: Option<String>,
    pub name: Option<String>,
    pub created_at: String,
}

impl FromRow for UserResponse {
    fn from_row(row: &Row) -> Result<Self, ApiError> {
        Ok(Self {
            id: db::get(row, 0)?,
            email: db::get(row, 1)?,
            name: db::get(row, 2)?,
            created_at: db::get(row, 3)?,
        })
    }
}

#[derive(Serialize, Deserialize, Debug)]
pub struct TokenResponse {
    pub access_token: String,
    pub token_type: String,
    pub expires_in: u64,
    pub user: UserResponse,
}

// ---------- rotas: e-mail e senha ----------

/// `POST /auth/register` — cria uma conta com e-mail e senha.
pub async fn register(
    State(state): State<AppState>,
    Json(body): Json<Credentials>,
) -> Result<(StatusCode, Json<UserResponse>), ApiError> {
    let email = normalize_email(&body.email)?;
    validate_password(&body.password)?;

    let hash = hash_password(body.password).await?;

    // Se o e-mail já existir, o INSERT não faz nada e não devolve linha.
    let rows = state
        .db
        .conn()
        .await?
        .query(
            "INSERT INTO users (email, password_hash) VALUES (?1, ?2)
             ON CONFLICT (email) DO NOTHING
             RETURNING id, email, name, created_at",
            params![email, hash],
        )
        .await?;

    match db::first::<UserResponse>(rows).await? {
        Some(user) => Ok((StatusCode::CREATED, Json(user))),
        None => Err(ApiError::Conflict("e-mail já cadastrado".into())),
    }
}

/// `POST /auth/login` — confere e-mail/senha e devolve um token.
pub async fn login(
    State(state): State<AppState>,
    Json(body): Json<Credentials>,
) -> Result<Json<TokenResponse>, ApiError> {
    let email = body.email.trim().to_lowercase();

    let rows = state
        .db
        .conn()
        .await?
        .query(
            "SELECT id, password_hash FROM users WHERE email = ?1",
            params![email],
        )
        .await?;
    let row: Option<(i64, Option<String>)> = db::first(rows).await?;

    // Sem usuário (ou conta só de Google/Apple, sem senha): verifica contra um hash falso
    // para o tempo de resposta não revelar quais e-mails existem.
    let (user_id, stored_hash) = match row {
        Some((id, Some(hash))) => (Some(id), hash),
        _ => (None, DUMMY_HASH.clone()),
    };
    let password_ok = verify_password(body.password, stored_hash).await?;

    match user_id {
        Some(id) if password_ok => Ok(Json(issue_token(&state, id).await?)),
        _ => Err(ApiError::Unauthorized),
    }
}

// ---------- rotas: Google e Apple ----------

/// `POST /auth/google` — recebe o ID token do Google Sign-In.
pub async fn google(
    State(state): State<AppState>,
    Json(body): Json<GoogleLogin>,
) -> Result<Json<TokenResponse>, ApiError> {
    let provider = &state.social.google;
    let claims = provider.verify(&state.social.http, &body.id_token).await?;
    let name = claims.name.clone();
    let user_id = find_or_create_social_user(&state.db, provider, &claims, name).await?;
    Ok(Json(issue_token(&state, user_id).await?))
}

/// `POST /auth/apple` — recebe o identity token do "Sign in with Apple".
pub async fn apple(
    State(state): State<AppState>,
    Json(body): Json<AppleLogin>,
) -> Result<Json<TokenResponse>, ApiError> {
    let provider = &state.social.apple;
    let claims = provider
        .verify(&state.social.http, &body.identity_token)
        .await?;
    let name = body
        .name
        .map(|n| n.trim().chars().take(MAX_NAME_LEN).collect::<String>())
        .filter(|n| !n.is_empty());
    let user_id = find_or_create_social_user(&state.db, provider, &claims, name).await?;
    Ok(Json(issue_token(&state, user_id).await?))
}

/// Acha o usuário dono desta conta externa. Se não houver:
/// - liga a uma conta existente com o mesmo e-mail, **se o provedor confirmou o e-mail**;
/// - senão cria um usuário novo.
async fn find_or_create_social_user(
    db: &Db,
    provider: &Provider,
    claims: &IdentityClaims,
    name: Option<String>,
) -> Result<i64, ApiError> {
    let conn = db.conn().await?;
    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .await?;

    let rows = tx
        .query(
            "SELECT user_id FROM identities WHERE provider = ?1 AND subject = ?2",
            params![provider.name, claims.sub.as_str()],
        )
        .await?;
    let existing: Option<Col<i64>> = db::first(rows).await?;

    let user_id = if let Some(Col(id)) = existing {
        id
    } else {
        let verified_email = claims
            .email
            .as_deref()
            .filter(|_| claims.email_verified())
            .map(|e| e.trim().to_lowercase());

        let by_email: Option<Col<i64>> = match &verified_email {
            Some(email) => {
                let rows = tx
                    .query(
                        "SELECT id FROM users WHERE email = ?1",
                        params![email.as_str()],
                    )
                    .await?;
                db::first(rows).await?
            }
            None => None,
        };

        let id = match by_email {
            Some(Col(id)) => id,
            None => {
                let rows = tx
                    .query(
                        "INSERT INTO users (email, name) VALUES (?1, ?2) RETURNING id",
                        params![verified_email.clone(), name.clone()],
                    )
                    .await?;
                let Col(id): Col<i64> = db::one(rows).await?;
                id
            }
        };

        tx.execute(
            "INSERT INTO identities (provider, subject, user_id) VALUES (?1, ?2, ?3)",
            params![provider.name, claims.sub.as_str(), id],
        )
        .await?;
        id
    };

    // Completa o nome se ainda não tiver um.
    if let Some(name) = &name {
        tx.execute(
            "UPDATE users SET name = ?1 WHERE id = ?2 AND name IS NULL",
            params![name.as_str(), user_id],
        )
        .await?;
    }

    tx.commit().await?;
    Ok(user_id)
}

// ---------- rota protegida ----------

/// `GET /auth/me` — dados do usuário dono do token.
pub async fn me(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<UserResponse>, ApiError> {
    fetch_user(&state.db, user.id)
        .await?
        .map(Json)
        .ok_or(ApiError::Unauthorized)
}

async fn fetch_user(db: &Db, id: i64) -> Result<Option<UserResponse>, ApiError> {
    let rows = db
        .conn()
        .await?
        .query(
            "SELECT id, email, name, created_at FROM users WHERE id = ?1",
            params![id],
        )
        .await?;
    db::first(rows).await
}

async fn issue_token(state: &AppState, user_id: i64) -> Result<TokenResponse, ApiError> {
    let user = fetch_user(&state.db, user_id)
        .await?
        .ok_or_else(|| ApiError::Internal(format!("usuário {user_id} sumiu")))?;
    let now = now_secs();
    let claims = Claims {
        sub: user_id.to_string(),
        iat: now,
        exp: now + TOKEN_TTL_SECS,
    };
    let token = encode(&Header::new(Algorithm::HS256), &claims, &state.jwt.encoding)
        .map_err(|e| ApiError::Internal(e.to_string()))?;
    Ok(TokenResponse {
        access_token: token,
        token_type: "Bearer".into(),
        expires_in: TOKEN_TTL_SECS,
        user,
    })
}

// ---------- extrator de autenticação ----------

/// Usuário autenticado pelo header `Authorization: Bearer <token>`.
pub struct AuthUser {
    pub id: i64,
}

impl FromRequestParts<AppState> for AuthUser {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, state: &AppState) -> Result<Self, ApiError> {
        let token = parts
            .headers
            .get(AUTHORIZATION)
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.strip_prefix("Bearer "))
            .ok_or(ApiError::Unauthorized)?;

        let data = decode::<Claims>(
            token,
            &state.jwt.decoding,
            &Validation::new(Algorithm::HS256),
        )
        .map_err(|_| ApiError::Unauthorized)?;
        let id = data
            .claims
            .sub
            .parse()
            .map_err(|_| ApiError::Unauthorized)?;
        Ok(AuthUser { id })
    }
}

// ---------- utilitários ----------

fn normalize_email(raw: &str) -> Result<String, ApiError> {
    let email = raw.trim().to_lowercase();
    let valid = email.len() <= 254
        && !email.contains(char::is_whitespace)
        && matches!(email.split_once('@'), Some((user, domain))
            if !user.is_empty() && domain.contains('.') && !domain.starts_with('.') && !domain.ends_with('.'));
    if valid {
        Ok(email)
    } else {
        Err(ApiError::BadRequest("e-mail inválido".into()))
    }
}

fn validate_password(password: &str) -> Result<(), ApiError> {
    let len = password.chars().count();
    if len < MIN_PASSWORD_LEN {
        return Err(ApiError::BadRequest(format!(
            "a senha precisa ter pelo menos {MIN_PASSWORD_LEN} caracteres"
        )));
    }
    if len > MAX_PASSWORD_LEN {
        return Err(ApiError::BadRequest(format!(
            "a senha pode ter no máximo {MAX_PASSWORD_LEN} caracteres"
        )));
    }
    Ok(())
}

static DUMMY_HASH: LazyLock<String> = LazyLock::new(|| {
    Argon2::default()
        .hash_password(b"dummy-password-for-timing")
        .expect("hash falso")
        .to_string()
});

/// Argon2 é propositalmente lento: roda fora das threads do servidor.
async fn hash_password(password: String) -> Result<String, ApiError> {
    tokio::task::spawn_blocking(move || {
        Argon2::default()
            .hash_password(password.as_bytes())
            .map(|h| h.to_string())
            .map_err(|e| ApiError::Internal(e.to_string()))
    })
    .await
    .map_err(|e| ApiError::Internal(e.to_string()))?
}

async fn verify_password(password: String, hash: String) -> Result<bool, ApiError> {
    tokio::task::spawn_blocking(move || {
        Argon2::default()
            .verify_password(password.as_bytes(), hash.as_str())
            .is_ok()
    })
    .await
    .map_err(|e| ApiError::Internal(e.to_string()))
}

fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .expect("relógio antes de 1970")
        .as_secs()
}
