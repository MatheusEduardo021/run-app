use std::sync::Arc;

use axum::{
    Router,
    body::Body,
    http::{Request, StatusCode},
};
use http_body_util::BodyExt;
use jsonwebtoken::{Algorithm, DecodingKey, EncodingKey, Header, encode};
use pace_api::{
    AppState,
    auth::JwtKeys,
    db, router,
    social::{APPLE_ISSUERS, GOOGLE_ISSUERS, KeySource, Provider, SocialAuth},
};
use serde_json::{Value, json};
use tower::ServiceExt;

const PROVIDER_KEY: &[u8] = b"chave-de-teste-dos-provedores";
const GOOGLE_AUD: &str = "google-client-id-teste";
const APPLE_AUD: &str = "com.matheuseduardo021.pace";

fn static_keys(kid: &str) -> KeySource {
    KeySource::Static(
        [(
            kid.to_string(),
            (
                DecodingKey::from_secret(PROVIDER_KEY).unwrap(),
                Algorithm::HS256,
            ),
        )]
        .into(),
    )
}

async fn app_with(google_auds: Vec<String>) -> Router {
    let db = db::Db::open_local(":memory:").await.unwrap();
    let social = SocialAuth::new(
        Provider::new("google", GOOGLE_ISSUERS, google_auds, static_keys("g1")),
        Provider::new(
            "apple",
            APPLE_ISSUERS,
            vec![APPLE_AUD.into()],
            static_keys("a1"),
        ),
    );
    router(AppState {
        db,
        jwt: Arc::new(JwtKeys::new(b"segredo-de-teste-com-mais-de-32-bytes!!")),
        social: Arc::new(social),
    })
}

async fn app() -> Router {
    app_with(vec![GOOGLE_AUD.into()]).await
}

fn now() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs()
}

/// Gera um "ID token" como o do provedor, assinado com a chave de teste.
fn provider_token(kid: &str, mut claims: Value) -> String {
    let defaults = json!({ "iat": now(), "exp": now() + 600 });
    for (k, v) in defaults.as_object().unwrap() {
        claims
            .as_object_mut()
            .unwrap()
            .entry(k.clone())
            .or_insert(v.clone());
    }
    let mut header = Header::new(Algorithm::HS256);
    header.kid = Some(kid.into());
    encode(
        &header,
        &claims,
        &EncodingKey::from_secret(PROVIDER_KEY).unwrap(),
    )
    .unwrap()
}

fn google_token(sub: &str, email: &str, verified: bool) -> String {
    provider_token(
        "g1",
        json!({
            "iss": "https://accounts.google.com", "aud": GOOGLE_AUD, "sub": sub,
            "email": email, "email_verified": verified, "name": "Gabi Google"
        }),
    )
}

async fn call(
    app: &Router,
    method: &str,
    uri: &str,
    body: Option<Value>,
    token: Option<&str>,
) -> (StatusCode, Value) {
    let mut req = Request::builder().method(method).uri(uri);
    if let Some(t) = token {
        req = req.header("authorization", format!("Bearer {t}"));
    }
    let req = match body {
        Some(b) => req
            .header("content-type", "application/json")
            .body(Body::from(b.to_string())),
        None => req.body(Body::empty()),
    }
    .unwrap();
    let res = app.clone().oneshot(req).await.unwrap();
    let status = res.status();
    let bytes = res.into_body().collect().await.unwrap().to_bytes();
    let json = serde_json::from_slice(&bytes).unwrap_or(Value::Null);
    (status, json)
}

#[tokio::test]
async fn register_login_and_me() {
    let app = app().await;
    let creds = json!({ "email": "  Ana@Exemplo.com ", "password": "senha-forte-123" });

    let (s, user) = call(&app, "POST", "/auth/register", Some(creds.clone()), None).await;
    assert_eq!(s, StatusCode::CREATED);
    assert_eq!(user["email"], "ana@exemplo.com");
    assert!(user.get("password_hash").is_none());

    let (s, _) = call(&app, "POST", "/auth/register", Some(creds.clone()), None).await;
    assert_eq!(s, StatusCode::CONFLICT);

    let (s, login) = call(&app, "POST", "/auth/login", Some(creds), None).await;
    assert_eq!(s, StatusCode::OK);
    assert_eq!(login["token_type"], "Bearer");
    let token = login["access_token"].as_str().unwrap();

    let (s, me) = call(&app, "GET", "/auth/me", None, Some(token)).await;
    assert_eq!(s, StatusCode::OK);
    assert_eq!(me["id"], user["id"]);
}

#[tokio::test]
async fn wrong_password_and_unknown_email_are_401() {
    let app = app().await;
    call(
        &app,
        "POST",
        "/auth/register",
        Some(json!({ "email": "bia@ex.com", "password": "12345678" })),
        None,
    )
    .await;

    let (s, body) = call(
        &app,
        "POST",
        "/auth/login",
        Some(json!({ "email": "bia@ex.com", "password": "errada!!" })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::UNAUTHORIZED);
    assert_eq!(body["error"], "credenciais inválidas");

    let (s, _) = call(
        &app,
        "POST",
        "/auth/login",
        Some(json!({ "email": "nao@existe.com", "password": "12345678" })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn validation_errors() {
    let app = app().await;
    let (s, _) = call(
        &app,
        "POST",
        "/auth/register",
        Some(json!({ "email": "sem-arroba", "password": "12345678" })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::BAD_REQUEST);
    let (s, _) = call(
        &app,
        "POST",
        "/auth/register",
        Some(json!({ "email": "a@b.com", "password": "curta" })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn me_requires_valid_token() {
    let app = app().await;
    let (s, _) = call(&app, "GET", "/auth/me", None, None).await;
    assert_eq!(s, StatusCode::UNAUTHORIZED);
    let (s, _) = call(&app, "GET", "/auth/me", None, Some("token.invalido.xyz")).await;
    assert_eq!(s, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn google_creates_user_and_reuses_it() {
    let app = app().await;
    let token = google_token("g-123", "gabi@gmail.com", true);

    let (s, first) = call(
        &app,
        "POST",
        "/auth/google",
        Some(json!({ "id_token": token })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::OK, "{first}");
    assert_eq!(first["user"]["email"], "gabi@gmail.com");
    assert_eq!(first["user"]["name"], "Gabi Google");

    let (s, again) = call(
        &app,
        "POST",
        "/auth/google",
        Some(json!({ "id_token": token })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::OK);
    assert_eq!(again["user"]["id"], first["user"]["id"]);

    let (s, me) = call(
        &app,
        "GET",
        "/auth/me",
        None,
        again["access_token"].as_str(),
    )
    .await;
    assert_eq!(s, StatusCode::OK);
    assert_eq!(me["id"], first["user"]["id"]);
}

#[tokio::test]
async fn google_links_to_password_account_only_when_email_verified() {
    let app = app().await;
    let (_, user) = call(
        &app,
        "POST",
        "/auth/register",
        Some(json!({ "email": "ana@ex.com", "password": "12345678" })),
        None,
    )
    .await;

    let unverified = google_token("g-x", "ana@ex.com", false);
    let (s, other) = call(
        &app,
        "POST",
        "/auth/google",
        Some(json!({ "id_token": unverified })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::OK);
    assert_ne!(other["user"]["id"], user["id"]);
    assert!(other["user"]["email"].is_null());

    let verified = google_token("g-y", "ANA@ex.com", true);
    let (s, linked) = call(
        &app,
        "POST",
        "/auth/google",
        Some(json!({ "id_token": verified })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::OK);
    assert_eq!(linked["user"]["id"], user["id"]);
}

#[tokio::test]
async fn google_rejects_bad_tokens() {
    let app = app().await;
    let wrong_aud = provider_token(
        "g1",
        json!({ "iss": "https://accounts.google.com", "aud": "outro-app", "sub": "1" }),
    );
    let expired = provider_token(
        "g1",
        json!({ "iss": "https://accounts.google.com", "aud": GOOGLE_AUD, "sub": "1", "exp": now() - 3600 }),
    );
    let wrong_iss = provider_token(
        "g1",
        json!({ "iss": "https://evil.example", "aud": GOOGLE_AUD, "sub": "1" }),
    );
    let unknown_kid = provider_token(
        "zz",
        json!({ "iss": "https://accounts.google.com", "aud": GOOGLE_AUD, "sub": "1" }),
    );
    let apple_token_on_google = provider_token(
        "a1",
        json!({ "iss": "https://appleid.apple.com", "aud": APPLE_AUD, "sub": "1" }),
    );

    for t in [
        wrong_aud,
        expired,
        wrong_iss,
        unknown_kid,
        apple_token_on_google,
        "lixo".into(),
    ] {
        let (s, _) = call(
            &app,
            "POST",
            "/auth/google",
            Some(json!({ "id_token": t })),
            None,
        )
        .await;
        assert_eq!(s, StatusCode::UNAUTHORIZED);
    }
}

#[tokio::test]
async fn google_disabled_without_client_ids() {
    let app = app_with(vec![]).await;
    let (s, body) = call(
        &app,
        "POST",
        "/auth/google",
        Some(json!({ "id_token": google_token("1", "a@b.com", true) })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::SERVICE_UNAVAILABLE);
    assert!(body["error"].as_str().unwrap().contains("google"));
}

#[tokio::test]
async fn apple_keeps_name_from_first_login() {
    let app = app().await;
    let token = provider_token(
        "a1",
        json!({
            "iss": "https://appleid.apple.com", "aud": APPLE_AUD, "sub": "apple-001",
            "email": "xyz@privaterelay.appleid.com", "email_verified": "true"
        }),
    );

    let (s, first) = call(
        &app,
        "POST",
        "/auth/apple",
        Some(json!({ "identity_token": token, "name": "Maria Apple" })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::OK, "{first}");
    assert_eq!(first["user"]["name"], "Maria Apple");
    assert_eq!(first["user"]["email"], "xyz@privaterelay.appleid.com");

    // Logins seguintes: a Apple não manda mais o nome, mas a conta é a mesma e o nome fica.
    let (s, again) = call(
        &app,
        "POST",
        "/auth/apple",
        Some(json!({ "identity_token": token })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::OK);
    assert_eq!(again["user"]["id"], first["user"]["id"]);
    assert_eq!(again["user"]["name"], "Maria Apple");
}

#[tokio::test]
async fn social_only_account_cannot_login_with_password() {
    let app = app().await;
    call(
        &app,
        "POST",
        "/auth/google",
        Some(json!({ "id_token": google_token("g-9", "so@google.com", true) })),
        None,
    )
    .await;
    let (s, _) = call(
        &app,
        "POST",
        "/auth/login",
        Some(json!({ "email": "so@google.com", "password": "qualquer123" })),
        None,
    )
    .await;
    assert_eq!(s, StatusCode::UNAUTHORIZED);
}
