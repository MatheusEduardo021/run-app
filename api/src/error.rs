use axum::{
    Json,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde_json::json;

/// Erros devolvidos pela API como `{ "error": "<mensagem>" }`.
#[derive(Debug)]
pub enum ApiError {
    BadRequest(String),
    Unauthorized,
    NotFound,
    Conflict(String),
    /// Recurso desligado na configuração do servidor (ex.: login com Google sem client ID).
    Unavailable(String),
    Internal(String),
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            ApiError::BadRequest(m) => (StatusCode::BAD_REQUEST, m),
            ApiError::Unauthorized => (StatusCode::UNAUTHORIZED, "credenciais inválidas".into()),
            ApiError::NotFound => (StatusCode::NOT_FOUND, "não encontrado".into()),
            ApiError::Conflict(m) => (StatusCode::CONFLICT, m),
            ApiError::Unavailable(m) => (StatusCode::SERVICE_UNAVAILABLE, m),
            ApiError::Internal(m) => {
                tracing::error!("erro interno: {m}");
                (StatusCode::INTERNAL_SERVER_ERROR, "erro interno".into())
            }
        };
        (status, Json(json!({ "error": message }))).into_response()
    }
}

impl From<libsql::Error> for ApiError {
    fn from(e: libsql::Error) -> Self {
        ApiError::Internal(e.to_string())
    }
}
