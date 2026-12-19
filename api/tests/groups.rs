use std::sync::Arc;

use axum::{
    Router,
    body::Body,
    http::{Request, StatusCode},
};
use http_body_util::BodyExt;
use pace_api::{
    AppState,
    auth::JwtKeys,
    db, router,
    social::{Provider, SocialAuth},
};
use serde_json::{Value, json};
use tower::ServiceExt;

async fn app() -> Router {
    let db = db::Db::open_local(":memory:").await.unwrap();
    router(AppState {
        db,
        jwt: Arc::new(JwtKeys::new(b"segredo-de-teste-com-mais-de-32-bytes!!")),
        social: Arc::new(SocialAuth::new(
            Provider::google(vec![]),
            Provider::apple(vec![]),
        )),
    })
}

async fn call(
    app: &Router,
    method: &str,
    uri: &str,
    body: Option<Value>,
    token: &str,
) -> (StatusCode, Value) {
    let req = Request::builder()
        .method(method)
        .uri(uri)
        .header("authorization", format!("Bearer {token}"));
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
    (
        status,
        serde_json::from_slice(&bytes).unwrap_or(Value::Null),
    )
}

/// Cria uma conta e devolve o token.
async fn user(app: &Router, email: &str) -> String {
    let creds = json!({ "email": email, "password": "senha-de-teste" });
    call(app, "POST", "/auth/register", Some(creds.clone()), "").await;
    let (_, login) = call(app, "POST", "/auth/login", Some(creds), "").await;
    login["access_token"].as_str().unwrap().to_string()
}

fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_millis() as i64
}

fn run(started_at_ms: i64, local_date: &str, km: f64) -> Value {
    json!({ "started_at_ms": started_at_ms, "local_date": local_date, "distance_m": km * 1000.0, "duration_ms": 1_800_000 })
}

async fn create_group(app: &Router, token: &str, period: &str, kind: &str, target: f64) -> Value {
    let body = json!({ "name": "Dupla do parque", "period": period, "target_kind": kind, "target_value": target, "display_name": "Ana" });
    let (s, group) = call(app, "POST", "/groups", Some(body), token).await;
    assert_eq!(s, StatusCode::CREATED, "{group}");
    group
}

#[tokio::test]
async fn together_goal_sums_both_members_in_the_week() {
    let app = app().await;
    let ana = user(&app, "ana@ex.com").await;
    let beto = user(&app, "beto@ex.com").await;

    let group = create_group(&app, &ana, "week", "distance", 20_000.0).await;
    let code = group["invite_code"].as_str().unwrap();
    assert_eq!(code.len(), 6);

    let (s, joined) = call(
        &app,
        "POST",
        "/groups/join",
        Some(json!({ "code": code.to_lowercase(), "display_name": "Beto" })),
        &beto,
    )
    .await;
    assert_eq!(s, StatusCode::OK, "{joined}");
    assert_eq!(joined["member_count"], 2);

    let t = now_ms() + 1_000;
    // Ana: 8 km nesta semana + 5 km na semana anterior (não conta).
    call(
        &app,
        "POST",
        "/runs",
        Some(json!({ "runs": [run(t, "2026-12-14", 8.0), run(t + 1, "2026-12-12", 5.0)] })),
        &ana,
    )
    .await;
    // Beto: 7 km agora + uma corrida de ANTES de entrar no grupo (não conta).
    call(
        &app,
        "POST",
        "/runs",
        Some(json!({ "runs": [run(t + 2, "2026-12-18", 7.0), run(1_000, "2026-12-15", 50.0)] })),
        &beto,
    )
    .await;

    let id = group["id"].as_i64().unwrap();
    let (s, progress) = call(
        &app,
        "GET",
        &format!("/groups/{id}?date=2026-12-18"),
        None,
        &beto,
    )
    .await;
    assert_eq!(s, StatusCode::OK, "{progress}");
    assert_eq!(progress["period_start"], "2026-12-13"); // domingo
    assert_eq!(progress["period_end"], "2026-12-19"); // sábado
    assert_eq!(progress["total"], 15_000.0);
    assert_eq!(progress["completed"], false);

    let members = progress["members"].as_array().unwrap();
    assert_eq!(members.len(), 2);
    assert_eq!(members[0]["display_name"], "Ana");
    assert_eq!(members[0]["distance_m"], 8_000.0);
    assert_eq!(members[0]["is_me"], false);
    assert_eq!(members[1]["display_name"], "Beto");
    assert_eq!(members[1]["is_me"], true);

    let feed = progress["feed"].as_array().unwrap();
    assert_eq!(feed.len(), 2);
    assert_eq!(feed[0]["display_name"], "Beto"); // mais recente primeiro

    // Mais 6 km da Ana: 21 km, meta batida.
    call(
        &app,
        "POST",
        "/runs",
        Some(json!({ "runs": [run(t + 3, "2026-12-19", 6.0)] })),
        &ana,
    )
    .await;
    let (_, progress) = call(
        &app,
        "GET",
        &format!("/groups/{id}?date=2026-12-19"),
        None,
        &ana,
    )
    .await;
    assert_eq!(progress["total"], 21_000.0);
    assert_eq!(progress["completed"], true);
}

#[tokio::test]
async fn monthly_goal_by_number_of_runs() {
    let app = app().await;
    let ana = user(&app, "ana@ex.com").await;
    let group = create_group(&app, &ana, "month", "runs", 3.0).await;
    let id = group["id"].as_i64().unwrap();
    let t = now_ms() + 1_000;
    call(&app, "POST", "/runs", Some(json!({ "runs": [run(t, "2026-12-01", 2.0), run(t + 1, "2026-12-31", 3.0), run(t + 2, "2027-01-01", 3.0)] })), &ana).await;

    let (_, progress) = call(
        &app,
        "GET",
        &format!("/groups/{id}?date=2026-12-18"),
        None,
        &ana,
    )
    .await;
    assert_eq!(progress["period_start"], "2026-12-01");
    assert_eq!(progress["period_end"], "2026-12-31");
    assert_eq!(progress["total"], 2.0);
    assert_eq!(progress["members"][0]["run_count"], 2);
}

#[tokio::test]
async fn bike_rides_count_only_in_goals_that_accept_them() {
    let app = app().await;
    let ana = user(&app, "ana@ex.com").await;
    let runs_only = create_group(&app, &ana, "month", "distance", 50_000.0).await;
    assert_eq!(runs_only["includes_bike"], false);
    let body = json!({ "name": "Pedal", "period": "month", "target_kind": "distance", "target_value": 50_000.0, "display_name": "Ana", "includes_bike": true });
    let (_, with_bike) = call(&app, "POST", "/groups", Some(body), &ana).await;
    assert_eq!(with_bike["includes_bike"], true);

    let t = now_ms() + 1_000;
    let mut ride = run(t + 1, "2026-12-10", 20.0);
    ride["kind"] = json!("bike");
    // Sem "kind" (app antigo) vale como corrida.
    let (s, _) = call(
        &app,
        "POST",
        "/runs",
        Some(json!({ "runs": [run(t, "2026-12-09", 5.0), ride] })),
        &ana,
    )
    .await;
    assert_eq!(s, StatusCode::OK);

    let total = |group: &Value| {
        let id = group["id"].as_i64().unwrap();
        let app = app.clone();
        let ana = ana.clone();
        async move {
            call(
                &app,
                "GET",
                &format!("/groups/{id}?date=2026-12-18"),
                None,
                &ana,
            )
            .await
            .1
        }
    };
    let progress = total(&runs_only).await;
    assert_eq!(progress["total"], 5_000.0);
    assert_eq!(progress["feed"].as_array().unwrap().len(), 1);
    let progress = total(&with_bike).await;
    assert_eq!(progress["total"], 25_000.0);
    assert_eq!(progress["feed"][0]["kind"], "bike");
    assert_eq!(progress["feed"][1]["kind"], "run");
}

#[tokio::test]
async fn runs_upload_is_idempotent_and_deletable() {
    let app = app().await;
    let ana = user(&app, "ana@ex.com").await;
    let group = create_group(&app, &ana, "week", "distance", 10_000.0).await;
    let id = group["id"].as_i64().unwrap();
    let t = now_ms() + 1_000;

    for _ in 0..2 {
        let (s, res) = call(
            &app,
            "POST",
            "/runs",
            Some(json!({ "runs": [run(t, "2026-12-18", 4.0)] })),
            &ana,
        )
        .await;
        assert_eq!(s, StatusCode::OK);
        assert_eq!(res["accepted"], json!([t]));
    }
    let (_, progress) = call(
        &app,
        "GET",
        &format!("/groups/{id}?date=2026-12-18"),
        None,
        &ana,
    )
    .await;
    assert_eq!(progress["total"], 4_000.0);

    let (s, _) = call(&app, "DELETE", &format!("/runs/{t}"), None, &ana).await;
    assert_eq!(s, StatusCode::NO_CONTENT);
    let (_, progress) = call(
        &app,
        "GET",
        &format!("/groups/{id}?date=2026-12-18"),
        None,
        &ana,
    )
    .await;
    assert_eq!(progress["total"], 0.0);
}

#[tokio::test]
async fn group_limits_and_privacy() {
    let app = app().await;
    let owner = user(&app, "dono@ex.com").await;
    let group = create_group(&app, &owner, "week", "distance", 10_000.0).await;
    let code = group["invite_code"].as_str().unwrap().to_string();
    let id = group["id"].as_i64().unwrap();

    // Quem não é membro não vê o grupo.
    let stranger = user(&app, "estranho@ex.com").await;
    let (s, _) = call(
        &app,
        "GET",
        &format!("/groups/{id}?date=2026-12-18"),
        None,
        &stranger,
    )
    .await;
    assert_eq!(s, StatusCode::NOT_FOUND);

    // Entrar de novo não duplica.
    let (_, again) = call(
        &app,
        "POST",
        "/groups/join",
        Some(json!({ "code": code, "display_name": "Dono 2" })),
        &owner,
    )
    .await;
    assert_eq!(again["member_count"], 1);

    for i in 0..4 {
        let t = user(&app, &format!("m{i}@ex.com")).await;
        let (s, _) = call(
            &app,
            "POST",
            "/groups/join",
            Some(json!({ "code": code, "display_name": format!("M{i}") })),
            &t,
        )
        .await;
        assert_eq!(s, StatusCode::OK);
    }
    let (s, body) = call(
        &app,
        "POST",
        "/groups/join",
        Some(json!({ "code": code, "display_name": "Sexto" })),
        &stranger,
    )
    .await;
    assert_eq!(s, StatusCode::CONFLICT, "{body}");

    let (s, _) = call(
        &app,
        "POST",
        "/groups/join",
        Some(json!({ "code": "ZZZZZZ", "display_name": "X" })),
        &stranger,
    )
    .await;
    assert_eq!(s, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn leaving_last_member_deletes_group() {
    let app = app().await;
    let ana = user(&app, "ana@ex.com").await;
    let group = create_group(&app, &ana, "week", "distance", 10_000.0).await;
    let id = group["id"].as_i64().unwrap();

    let (_, list) = call(&app, "GET", "/groups", None, &ana).await;
    assert_eq!(list.as_array().unwrap().len(), 1);

    let (s, _) = call(
        &app,
        "DELETE",
        &format!("/groups/{id}/membership"),
        None,
        &ana,
    )
    .await;
    assert_eq!(s, StatusCode::NO_CONTENT);
    let (_, list) = call(&app, "GET", "/groups", None, &ana).await;
    assert!(list.as_array().unwrap().is_empty());

    let beto = user(&app, "beto@ex.com").await;
    let (s, _) = call(
        &app,
        "POST",
        "/groups/join",
        Some(json!({ "code": group["invite_code"], "display_name": "Beto" })),
        &beto,
    )
    .await;
    assert_eq!(s, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn validation_errors() {
    let app = app().await;
    let ana = user(&app, "ana@ex.com").await;
    let bad_target = json!({ "name": "X", "period": "week", "target_kind": "runs", "target_value": 2.5, "display_name": "Ana" });
    let (s, _) = call(&app, "POST", "/groups", Some(bad_target), &ana).await;
    assert_eq!(s, StatusCode::BAD_REQUEST);

    let (s, _) = call(
        &app,
        "POST",
        "/runs",
        Some(json!({ "runs": [run(now_ms(), "2026-02-30", 5.0)] })),
        &ana,
    )
    .await;
    assert_eq!(s, StatusCode::BAD_REQUEST);

    let group = create_group(&app, &ana, "week", "distance", 10_000.0).await;
    let (s, _) = call(
        &app,
        "GET",
        &format!("/groups/{}?date=18/12/2026", group["id"]),
        None,
        &ana,
    )
    .await;
    assert_eq!(s, StatusCode::BAD_REQUEST);
}
