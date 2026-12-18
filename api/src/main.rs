use std::{env, net::SocketAddr, sync::Arc};

use pace_api::{
    AppState,
    auth::JwtKeys,
    db::Db,
    router,
    social::{Provider, SocialAuth},
};
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() {
    // Lê api/.env (se existir) antes de tudo; variáveis já definidas no terminal têm prioridade.
    let env_file = dotenvy::dotenv().ok();

    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "pace_api=info,tower_http=info".into()),
        )
        .init();
    if let Some(path) = &env_file {
        tracing::info!("configuração lida de {}", path.display());
    }

    // BIND_ADDR tem prioridade; senão usa a porta que a hospedagem informar em PORT (o Render faz isso).
    let addr: SocketAddr = env::var("BIND_ADDR")
        .or_else(|_| env::var("PORT").map(|port| format!("0.0.0.0:{port}")))
        .unwrap_or_else(|_| "0.0.0.0:3000".into())
        .parse()
        .expect("BIND_ADDR inválido (ex.: 0.0.0.0:3000)");

    let secret = match env::var("JWT_SECRET") {
        Ok(s) if s.len() >= 32 => s.into_bytes(),
        Ok(_) => panic!("JWT_SECRET precisa ter pelo menos 32 caracteres"),
        Err(_) => {
            tracing::warn!(
                "JWT_SECRET não definido: usando um segredo aleatório; os tokens deixam de valer ao reiniciar"
            );
            let mut buf = vec![0u8; 64];
            getrandom::fill(&mut buf).expect("gerador aleatório do sistema");
            buf
        }
    };

    // Com TURSO_DATABASE_URL usa o banco na nuvem; senão, um arquivo SQLite local.
    let db = match env::var("TURSO_DATABASE_URL")
        .ok()
        .filter(|u| !u.trim().is_empty())
    {
        Some(url) => {
            let token = env::var("TURSO_AUTH_TOKEN")
                .expect("TURSO_AUTH_TOKEN é obrigatório junto com TURSO_DATABASE_URL");
            tracing::info!("banco: Turso ({url})");
            Db::open_remote(url.trim(), token.trim()).await
        }
        None => {
            let path = env::var("DATABASE_URL").unwrap_or_else(|_| "pace.db".into());
            tracing::info!("banco: arquivo local {path}");
            Db::open_local(&path).await
        }
    }
    .expect("não foi possível abrir o banco");

    // Client IDs aceitos (separados por vírgula). Sem GOOGLE_CLIENT_IDS, o login com Google fica desligado.
    let google_ids = list_env("GOOGLE_CLIENT_IDS", "");
    // Na Apple o "client ID" é o bundle ID do app; host.exp.Exponent é o do Expo Go.
    let apple_ids = list_env(
        "APPLE_CLIENT_IDS",
        "com.matheuseduardo021.pace,host.exp.Exponent",
    );
    if google_ids.is_empty() {
        tracing::warn!("GOOGLE_CLIENT_IDS não definido: login com Google desligado");
    }

    let state = AppState {
        db,
        jwt: Arc::new(JwtKeys::new(&secret)),
        social: Arc::new(SocialAuth::new(
            Provider::google(google_ids),
            Provider::apple(apple_ids),
        )),
    };

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("não foi possível abrir a porta");
    tracing::info!("API ouvindo em http://{addr}");
    axum::serve(listener, router(state))
        .await
        .expect("servidor");
}

fn list_env(name: &str, default: &str) -> Vec<String> {
    env::var(name)
        .unwrap_or_else(|_| default.into())
        .split(',')
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect()
}
