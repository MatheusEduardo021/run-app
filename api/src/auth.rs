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
    password_hash::{PasswordHasher, PasswordVerifier},
    Argon2,
};
use axum::{
    extract::{FromRequestParts, State},
    http::{header::AUTHORIZATION, request::Parts, StatusCode},
    Json,
};
use jsonwebtoken::{decode, encode, Algorithm, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

use crate::{
    error::ApiError,
    social::{IdentityClaims, Provider},
    AppState,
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

#[derive(Serialize, Deserialize, Debug, sqlx::FromRow)]
pub struct UserResponse {
    pub id: i64,
    pub email: Option<String>,
    pub name: Option<String>,
    pub created_at: String,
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

    let row: Result<UserResponse, sqlx::Error> = sqlx::query_as(
        "INSERT INTO users (email, password_hash) VALUES (?, ?)
         RETURNING id, email, name, created_at",
    )
    .bind(&email)
    .bind(&hash)
    .fetch_one(&state.db)
    .await;

    match row {
        Ok(user) => Ok((StatusCode::CREATED, Json(user))),
        Err(sqlx::Error::Database(e)) if e.is_unique_violation() => {
            Err(ApiError::Conflict("e-mail já cadastrado".into()))
        }
        Err(e) => Err(e.into()),
    }
}

/// `POST /auth/login` — confere e-mail/senha e devolve um token.
pub async fn login(
    State(state): State<AppState>,
    Json(body): Json<Credentials>,
) -> Result<Json<TokenResponse>, ApiError> {
    let email = body.email.trim().to_lowercase();

    let row: Option<(i64, Option<String>)> =
        sqlx::query_as("SELECT id, password_hash FROM users WHERE email = ?")
            .bind(&email)
            .fetch_optional(&state.db)
            .await?;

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
    let claims = provider.verify(&state.social.http, &body.identity_token).await?;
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
    db: &SqlitePool,
    provider: &Provider,
    claims: &IdentityClaims,
    name: Option<String>,
) -> Result<i64, ApiError> {
    let mut tx = db.begin().await?;

    let existing: Option<(i64,)> =
        sqlx::query_as("SELECT user_id FROM identities WHERE provider = ? AND subject = ?")
            .bind(provider.name)
            .bind(&claims.sub)
            .fetch_optional(&mut *tx)
            .await?;

    let user_id = if let Some((id,)) = existing {
        id
    } else {
        let verified_email = claims
            .email
            .as_deref()
            .filter(|_| claims.email_verified())
            .map(|e| e.trim().to_lowercase());

        let by_email: Option<(i64,)> = match &verified_email {
            Some(email) => {
                sqlx::query_as("SELECT id FROM users WHERE email = ?")
                    .bind(email)
                    .fetch_optional(&mut *tx)
                    .await?
            }
            None => None,
        };

        let id = match by_email {
            Some((id,)) => id,
            None => {
                let (id,): (i64,) =
                    sqlx::query_as("INSERT INTO users (email, name) VALUES (?, ?) RETURNING id")
                        .bind(&verified_email)
                        .bind(&name)
                        .fetch_one(&mut *tx)
                        .await?;
                id
            }
        };

        sqlx::query("INSERT INTO identities (provider, subject, user_id) VALUES (?, ?, ?)")
            .bind(provider.name)
            .bind(&claims.sub)
            .bind(id)
            .execute(&mut *tx)
            .await?;
        id
    };

    // Completa o nome se ainda não tiver um.
    if name.is_some() {
        sqlx::query("UPDATE users SET name = ? WHERE id = ? AND name IS NULL")
            .bind(&name)
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
    }

    tx.commit().await?;
    Ok(user_id)
}

// ---------- rota protegida ----------

/// `GET /auth/me` — dados do usuário dono do token.
pub async fn me(State(state): State<AppState>, user: AuthUser) -> Result<Json<UserResponse>, ApiError> {
    fetch_user(&state.db, user.id)
        .await?
        .map(Json)
        .ok_or(ApiError::Unauthorized)
}

async fn fetch_user(db: &SqlitePool, id: i64) -> Result<Option<UserResponse>, ApiError> {
    Ok(sqlx::query_as("SELECT id, email, name, created_at FROM users WHERE id = ?")
        .bind(id)
        .fetch_optional(db)
        .await?)
}

async fn issue_token(state: &AppState, user_id: i64) -> Result<TokenResponse, ApiError> {
    let user = fetch_user(&state.db, user_id)
        .await?
        .ok_or_else(|| ApiError::Internal(format!("usuário {user_id} sumiu")))?;
    let now = now_secs();
    let claims = Claims { sub: user_id.to_string(), iat: now, exp: now + TOKEN_TTL_SECS };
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

        let data = decode::<Claims>(token, &state.jwt.decoding, &Validation::new(Algorithm::HS256))
            .map_err(|_| ApiError::Unauthorized)?;
        let id = data.claims.sub.parse().map_err(|_| ApiError::Unauthorized)?;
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
