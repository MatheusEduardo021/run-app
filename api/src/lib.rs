//! API do Pace: cadastro e login (senha, Google, Apple) e metas coletivas entre amigos.

pub mod auth;
pub mod db;
pub mod error;
pub mod groups;
pub mod social;

use std::sync::Arc;

use axum::{
    Router,
    routing::{delete, get, post},
};
use tower_http::{cors::CorsLayer, trace::TraceLayer};

/// Estado compartilhado entre as rotas.
#[derive(Clone)]
pub struct AppState {
    pub db: db::Db,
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
        .route("/groups", get(groups::list).post(groups::create))
        .route("/groups/join", post(groups::join))
        .route("/groups/{id}", get(groups::progress))
        .route("/groups/{id}/membership", delete(groups::leave))
        .route(
            "/runs",
            post(groups::upload_runs).delete(groups::delete_all_runs),
        )
        .route("/runs/{started_at_ms}", delete(groups::delete_run))
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
