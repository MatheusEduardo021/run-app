//! API do Pace: cadastro e login (senha, Google, Apple).

pub mod auth;
pub mod db;
pub mod error;
pub mod social;

use std::sync::Arc;

use axum::{
    routing::{get, post},
    Router,
};
use sqlx::SqlitePool;
use tower_http::{cors::CorsLayer, trace::TraceLayer};

/// Estado compartilhado entre as rotas.
#[derive(Clone)]
pub struct AppState {
    pub db: SqlitePool,
    pub jwt: Arc<auth::JwtKeys>,
    pub social: Arc<social::SocialAuth>,
}

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/health", get(|| async { "ok" }))
        .route("/auth/register", post(auth::register))
        .route("/auth/login", post(auth::login))
        .route("/auth/google", post(auth::google))
        .route("/auth/apple", post(auth::apple))
        .route("/auth/me", get(auth::me))
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
