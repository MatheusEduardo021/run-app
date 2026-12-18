# Pace API (Rust)

API de cadastro e login por e-mail/senha, **Google** e **Apple** ("Entrar com a Apple" / iCloud), e de **metas em grupo** entre amigos. Feita com **axum**, **SQLite** (via libsql: arquivo local ou **Turso** na nuvem), senhas com **Argon2id** e tokens **JWT** (HS256, validade de 7 dias).

## Rodar

```powershell
cd api
cargo run
```

A configuração fica em `api/.env` (fora do git; modelo em `api/.env.example`). Variáveis definidas no terminal têm prioridade.
Com um `JWT_SECRET` fixo no `.env`, reiniciar a API não derruba o login de ninguém.

**O app precisa da API rodando** para entrar, criar conta e usar metas em grupo. Se aparecer
"Não foi possível falar com a API", confira se o `cargo run` está ativo.

| Variável | Padrão | Para quê |
|---|---|---|
| `JWT_SECRET` | aleatório a cada início (tokens caem ao reiniciar) | segredo que assina os tokens, mínimo 32 caracteres |
| `GOOGLE_CLIENT_IDS` | vazio (Google desligado) | client IDs do Google aceitos, separados por vírgula (iOS e Web) |
| `APPLE_CLIENT_IDS` | `com.matheuseduardo021.pace,host.exp.Exponent` | bundle IDs aceitos (`host.exp.Exponent` é o Expo Go) |
| `DATABASE_URL` | `pace.db` | arquivo do banco local (criado automaticamente); ignorado se houver Turso |
| `TURSO_DATABASE_URL` | vazio (usa o arquivo local) | banco no Turso, ex.: `libsql://pace-seuusuario.turso.io` |
| `TURSO_AUTH_TOKEN` | — | token do banco no Turso (obrigatório junto com a URL) |
| `BIND_ADDR` | `0.0.0.0:$PORT` ou `0.0.0.0:3000` | endereço/porta do servidor (o Render informa a porta em `PORT`) |
| `RUST_LOG` | `pace_api=info,tower_http=info` | nível de log |

Testes: `cargo test`. Lint: `cargo clippy --all-targets`.

## Endpoints

Erros sempre vêm como `{ "error": "mensagem" }`.

| Método e rota | Corpo | Resposta |
|---|---|---|
| `GET /health` | — | `ok` |
| `POST /auth/register` | `{ "email", "password" }` | `201` `{ id, email, name, created_at }` · `400` dados inválidos · `409` e-mail já cadastrado |
| `POST /auth/login` | `{ "email", "password" }` | `200` `{ access_token, token_type: "Bearer", expires_in, user }` · `401` credenciais inválidas |
| `POST /auth/google` | `{ "id_token" }` (do Google Sign-In) | `200` igual ao login · `401` token inválido · `503` Google não configurado |
| `POST /auth/apple` | `{ "identity_token", "name"? }` (do Sign in with Apple) | `200` igual ao login · `401` token inválido |
| `GET /auth/me` | header `Authorization: Bearer <token>` | `200` `{ id, email, name, created_at }` · `401` |

### Metas em grupo

Todas as rotas abaixo exigem `Authorization: Bearer <token>`.

| Método e rota | Corpo | Resposta |
|---|---|---|
| `POST /groups` | `{ name, period: "week"\|"month", target_kind: "distance"\|"runs", target_value, display_name }` | `201` meta com `invite_code` (quem cria já entra) |
| `POST /groups/join` | `{ code, display_name }` | `200` meta · `400` código não encontrado · `409` meta cheia (5 pessoas) |
| `GET /groups` | — | metas de que participo |
| `GET /groups/{id}?date=AAAA-MM-DD` | — | progresso do período que contém `date`: total, por membro e últimas corridas · `404` se não for membro |
| `DELETE /groups/{id}/membership` | — | `204` sai da meta (a última pessoa a sair apaga a meta) |
| `POST /runs` | `{ runs: [{ started_at_ms, local_date, distance_m, duration_ms }] }` | `200` `{ accepted }`. Reenviar não duplica |
| `DELETE /runs/{started_at_ms}` · `DELETE /runs` | — | `204` apaga uma corrida ou todas |

Regras: a meta é "juntos" (a soma de todos precisa bater o alvo). Semana vai de domingo a sábado.
O período é calculado com a data local que o app envia, então cada um conta no seu fuso.
Só contam corridas feitas depois de a pessoa entrar na meta. A API recebe só o resumo da corrida, nunca o percurso.

### Login com Google/Apple

Nos logins com Google/Apple a API confere a assinatura do token com as chaves públicas do provedor
(baixadas e guardadas em cache por 1 hora), o emissor, o destinatário (client ID / bundle ID) e a validade.
Se o provedor confirmar o e-mail e já existir uma conta com ele, a conta externa é ligada a ela; senão, uma conta nova é criada.
Contas criadas só com Google/Apple não têm senha.

Regras: o e-mail é normalizado (sem espaços, minúsculo); a senha tem de 8 a 128 caracteres.
O login responde igual (e em tempo parecido) para e-mail inexistente e senha errada, para não revelar quais e-mails estão cadastrados.

Para testar do iPhone no Expo Go, use o IP do PC na rede local (ex.: `http://192.168.0.10:3000`), não `localhost`.

## Compilador no Windows

Neste PC o Rust usa o toolchain **GNU** (`rustup default stable-x86_64-pc-windows-gnu`) com o **MinGW-w64** (WinLibs) para compilar o SQLite embutido, sem precisar do Visual Studio.
Se `cargo build` reclamar de `gcc` ou `dlltool`, abra um terminal novo (para pegar o PATH atualizado) ou instale o MinGW:

```powershell
winget install --id BrechtSanders.WinLibs.POSIX.UCRT -e
```

## Configurar o login com Google

1. No [Google Cloud Console](https://console.cloud.google.com/apis/credentials), crie um projeto e a tela de consentimento OAuth.
2. Crie um client ID do tipo **iOS** com o bundle ID `com.matheuseduardo021.pace` e um do tipo **Web** (usado como audiência do token).
3. No app (`mobile/.env.local`): `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` e `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
4. Na API: `GOOGLE_CLIENT_IDS=<id-ios>,<id-web>`.
5. Gere um development build (o Google não funciona no Expo Go): `npx expo run:ios` ou `eas build --profile development`.

O "Entrar com a Apple" funciona no Expo Go sem configuração. No build próprio, ative a capability
"Sign in with Apple" no App ID (o EAS faz isso sozinho com `ios.usesAppleSignIn`).

Em produção, a API precisa estar em **HTTPS**: o iPhone bloqueia HTTP comum fora do desenvolvimento.

## Publicar de graça (Render + Turso)

- **Turso** guarda o banco (SQLite na nuvem, plano gratuito).
- **Render** roda a API a partir deste repositório (plano gratuito, usando o `Dockerfile` desta pasta e o `render.yaml` da raiz).

1. No Turso, crie um banco e gere um token: `TURSO_DATABASE_URL` (`libsql://...`) e `TURSO_AUTH_TOKEN`.
2. No Render: **New > Blueprint**, escolha este repositório e cole as duas variáveis do Turso. O `JWT_SECRET` é gerado pelo Render.
3. Teste `https://<seu-servico>.onrender.com/health`, que deve responder `ok`.

No plano gratuito a API dorme depois de 15 minutos sem uso e leva cerca de 1 minuto para acordar. O app espera até 90 segundos
e mostra "Acordando o servidor…" na tela de login. O GitHub Actions (`.github/workflows/api.yml`) roda os testes e monta a mesma
imagem Docker a cada mudança em `api/`.

