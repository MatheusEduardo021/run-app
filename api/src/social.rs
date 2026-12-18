//! Verificação dos tokens de identidade do Google e da Apple ("Sign in with Apple").
//!
//! O app faz o login no Google/Apple e manda para a API o **ID token** (um JWT assinado
//! pelo provedor). Aqui conferimos a assinatura com as chaves públicas (JWKS) do provedor,
//! o emissor (`iss`), o destinatário (`aud` = nosso client ID / bundle ID) e a validade (`exp`).

use std::{
    collections::HashMap,
    time::{Duration, Instant},
};

use jsonwebtoken::{Algorithm, DecodingKey, Validation, decode, decode_header, jwk::JwkSet};
use serde::Deserialize;
use tokio::sync::RwLock;

use crate::error::ApiError;

const KEYS_TTL: Duration = Duration::from_secs(60 * 60);

pub const GOOGLE_JWKS_URL: &str = "https://www.googleapis.com/oauth2/v3/certs";
pub const GOOGLE_ISSUERS: &[&str] = &["https://accounts.google.com", "accounts.google.com"];
pub const APPLE_JWKS_URL: &str = "https://appleid.apple.com/auth/keys";
pub const APPLE_ISSUERS: &[&str] = &["https://appleid.apple.com"];

/// Dados que interessam do token do provedor.
#[derive(Debug, Deserialize)]
pub struct IdentityClaims {
    /// Identificador estável do usuário no provedor.
    pub sub: String,
    pub email: Option<String>,
    /// Google manda `true`; a Apple às vezes manda `"true"` (texto).
    #[serde(default)]
    email_verified: Option<serde_json::Value>,
    pub name: Option<String>,
}

impl IdentityClaims {
    pub fn email_verified(&self) -> bool {
        match &self.email_verified {
            Some(serde_json::Value::Bool(b)) => *b,
            Some(serde_json::Value::String(s)) => s == "true",
            _ => false,
        }
    }
}

type KeyMap = HashMap<String, (DecodingKey, Algorithm)>;

/// De onde vêm as chaves que validam a assinatura.
pub enum KeySource {
    /// JWKS do provedor, baixado e guardado em cache por [`KEYS_TTL`].
    Remote {
        url: String,
        cache: RwLock<Option<(Instant, KeyMap)>>,
    },
    /// Chaves fixas (usado nos testes).
    Static(KeyMap),
}

impl KeySource {
    pub fn remote(url: &str) -> Self {
        KeySource::Remote {
            url: url.to_string(),
            cache: RwLock::new(None),
        }
    }

    async fn key(
        &self,
        http: &reqwest::Client,
        kid: &str,
    ) -> Result<(DecodingKey, Algorithm), ApiError> {
        match self {
            KeySource::Static(keys) => keys.get(kid).cloned().ok_or(ApiError::Unauthorized),
            KeySource::Remote { url, cache } => {
                if let Some((fetched_at, keys)) = cache.read().await.as_ref()
                    && fetched_at.elapsed() < KEYS_TTL
                    && let Some(k) = keys.get(kid)
                {
                    return Ok(k.clone());
                }
                // Cache vencido ou chave nova (o provedor troca as chaves de tempos em tempos).
                let keys = fetch_jwks(http, url).await?;
                let found = keys.get(kid).cloned();
                *cache.write().await = Some((Instant::now(), keys));
                found.ok_or(ApiError::Unauthorized)
            }
        }
    }
}

async fn fetch_jwks(http: &reqwest::Client, url: &str) -> Result<KeyMap, ApiError> {
    let set: JwkSet = http
        .get(url)
        .send()
        .await
        .and_then(|r| r.error_for_status())
        .map_err(|e| ApiError::Internal(format!("falha ao baixar chaves de {url}: {e}")))?
        .json()
        .await
        .map_err(|e| ApiError::Internal(format!("JWKS inválido em {url}: {e}")))?;

    Ok(set
        .keys
        .iter()
        .filter_map(|jwk| {
            let kid = jwk.common.key_id.clone()?;
            let key = DecodingKey::from_jwk(jwk).ok()?;
            Some((kid, (key, Algorithm::RS256)))
        })
        .collect())
}

/// Um provedor de login (Google ou Apple).
pub struct Provider {
    pub name: &'static str,
    issuers: Vec<String>,
    /// Client IDs aceitos. Vazio = provedor desligado.
    audiences: Vec<String>,
    keys: KeySource,
}

impl Provider {
    pub fn new(
        name: &'static str,
        issuers: &[&str],
        audiences: Vec<String>,
        keys: KeySource,
    ) -> Self {
        Self {
            name,
            issuers: issuers.iter().map(|s| s.to_string()).collect(),
            audiences,
            keys,
        }
    }

    pub fn google(client_ids: Vec<String>) -> Self {
        Self::new(
            "google",
            GOOGLE_ISSUERS,
            client_ids,
            KeySource::remote(GOOGLE_JWKS_URL),
        )
    }

    pub fn apple(client_ids: Vec<String>) -> Self {
        Self::new(
            "apple",
            APPLE_ISSUERS,
            client_ids,
            KeySource::remote(APPLE_JWKS_URL),
        )
    }

    pub async fn verify(
        &self,
        http: &reqwest::Client,
        token: &str,
    ) -> Result<IdentityClaims, ApiError> {
        if self.audiences.is_empty() {
            return Err(ApiError::Unavailable(format!(
                "login com {} não está configurado no servidor",
                self.name
            )));
        }
        let header = decode_header(token).map_err(|_| ApiError::Unauthorized)?;
        let kid = header.kid.ok_or(ApiError::Unauthorized)?;
        let (key, alg) = self.keys.key(http, &kid).await?;
        if header.alg != alg {
            return Err(ApiError::Unauthorized);
        }

        let mut validation = Validation::new(alg);
        validation.set_audience(&self.audiences);
        validation.set_issuer(&self.issuers);
        validation.leeway = 60;

        decode::<IdentityClaims>(token, &key, &validation)
            .map(|d| d.claims)
            .map_err(|e| {
                tracing::info!("token {} recusado: {e}", self.name);
                ApiError::Unauthorized
            })
    }
}

/// Os provedores de login social configurados.
pub struct SocialAuth {
    pub http: reqwest::Client,
    pub google: Provider,
    pub apple: Provider,
}

impl SocialAuth {
    pub fn new(google: Provider, apple: Provider) -> Self {
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(10))
            .build()
            .expect("cliente HTTP");
        Self {
            http,
            google,
            apple,
        }
    }
}
