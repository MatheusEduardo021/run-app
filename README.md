# Run!

Aplicativo pessoal de corrida (antes chamado Run!) para iPhone, feito com **Expo SDK 58**, **React Native**, **TypeScript** e **Expo Router**.
Registra corridas pelo GPS, desenha o percurso no mapa, gera uma imagem PNG do resumo e guarda tudo localmente (SQLite).

## Como rodar no iPhone (Expo Go)

1. Instale o **Expo Go** pela App Store e entre na sua conta Expo.
2. No PC, faça login uma vez: `npx expo login` (mesma conta do Expo Go).
3. Na pasta do app: `cd mobile` e depois `npx expo start`
4. Leia o QR code com a câmera do iPhone (PC e iPhone no mesmo Wi‑Fi).

Se a rede bloquear a conexão, use `npx expo start --tunnel`.

Todas as bibliotecas usadas existem dentro do Expo Go, então **não é preciso um development build** para testar.
No Expo Go os textos de permissão exibidos são os do próprio Expo Go; os textos do Run! (em `app.json`) aparecem no build instalável.

## Baixar o app

A release [**download**](https://github.com/MatheusEduardo021/run-app/releases/tag/download) sempre tem a versão mais recente dos dois (cada build troca o seu arquivo):

- Android: [Run.apk](https://github.com/MatheusEduardo021/run-app/releases/download/download/Run.apk)
- iPhone: [Run.ipa](https://github.com/MatheusEduardo021/run-app/releases/download/download/Run.ipa) (instale com o Sideloadly)

## Instalar no iPhone sem o Expo Go (grátis)

1. No GitHub: aba **Actions** > **iPhone (Sideloadly)** > **Run workflow**. Em uns 10 minutos sai um Release com o `Run.ipa`.
2. Baixe o `Run.ipa` e instale com o [Sideloadly](https://sideloadly.io) usando seu Apple ID (iPhone no cabo).
3. No iPhone: ligue o Modo de Desenvolvedor e confie no seu Apple ID em Ajustes > Geral > VPN e Gerenciamento de Dispositivos.

Com Apple ID gratuito o app vale por 7 dias (depois é só reinstalar o mesmo arquivo; os dados ficam) e o "Entrar com a Apple" fica escondido.

## Instalar no Android (APK)

1. No GitHub: aba **Actions** > **Android (APK)** > **Run workflow**. Em uns 15 minutos sai um Release `android-N` com o `Run.apk`.
2. No celular Android, abra o link do Release, baixe o `Run.apk` e instale (na primeira vez o Android pede para permitir apps desta fonte).

Não expira e as versões novas instalam por cima, sem perder os dados, porque todo APK é assinado com a mesma chave
(secrets `ANDROID_KEYSTORE_BASE64` e `ANDROID_KEYSTORE_PASSWORD`; plugin `mobile/plugins/withAndroidReleaseSigning.js`).
No Android o mapa é o MapLibre com o estilo Liberty do [OpenFreeMap](https://openfreemap.org) (OpenStreetMap, sem chave),
e durante a atividade aparece uma notificação fixa: é ela que mantém o GPS ligado com a tela desligada.

### Atualizar sem cabo (EAS Update)

Mudanças só de JavaScript (telas, textos, cores, correções) chegam pelo ar: dentro de `mobile/`, rode

```bash
npm run update:all -- --message "o que mudou"   # iPhone e Android (ou update:iphone / update:android)
```

Na próxima vez que o app abrir, ele baixa a versão nova e pergunta se pode reiniciar.
As variáveis (`EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SIDELOAD_BUILD`) vêm do ambiente `production` do projeto no expo.dev.

Mudou algo nativo (biblioteca nova com código nativo, permissão, plugin no `app.json`)? Aí precisa de um `Run.ipa` novo:
suba o `version` no `app.json` (ex.: 1.1.0 → 1.2.0) e rode o workflow. O app só aceita atualizações da mesma `version`
(`runtimeVersion: appVersion`), então um iPhone com o app antigo nunca recebe código que ele não consegue rodar.

## Estrutura do repositório

| Pasta | O que tem |
|---|---|
| `mobile/` | o app Expo / React Native |
| `api/` | API em Rust: login (e-mail/senha, Google e Apple) e metas em grupo (veja [api/README.md](api/README.md)) |

Para entrar no app, a API precisa estar rodando. Em desenvolvimento: `cd api` e `cargo run`; o app procura a API no mesmo IP do PC do `expo start`, porta 3000.
Publicada (grátis, Render + Turso): veja "Publicar de graça" no [README da API](api/README.md) e use `EXPO_PUBLIC_API_URL` no app.
O login com a Apple funciona no Expo Go; o login com Google precisa de um development build (veja o README da API).

## Comandos úteis (dentro de `mobile/`)

| Comando | Para quê |
|---|---|
| `npm start` | inicia o servidor de desenvolvimento |
| `npm run typecheck` | confere os tipos do TypeScript |
| `npm run lint` | confere padrões de código (ESLint) |
| `npx expo-doctor` | diagnostica dependências e configuração |
| `npx expo install <pacote>` | instala bibliotecas na versão compatível com o SDK |
| `npm run update:iphone` | publica uma atualização pelo ar para o app instalado no iPhone |

## Arquitetura do app

```
mobile/src/
├── app/                 Rotas (Expo Router). Cada arquivo é uma tela; telas são "finas".
│   ├── _layout.tsx      Banco (SQLiteProvider) + perfil + proteção de rotas (onboarding)
│   ├── (tabs)/          Início, Progresso, Histórico, Perfil (barra inferior)
│   ├── onboarding/      Primeiro acesso
│   ├── activity/        prepare (GPS/permissões) → running → summary
│   ├── history/[id]     Detalhes de uma corrida
│   └── profile/edit     Edição do perfil
├── features/            Lógica + componentes de cada funcionalidade
│   ├── profile/         ProfileProvider (Context), formulário, validação, seletor de avatar
│   ├── running/         trackingEngine (funções puras), useActivityTracker, useLocationReadiness
│   ├── activity-report/ Cartão do percurso (vira PNG), estatísticas, salvar/compartilhar
│   ├── history/         Hooks de leitura das corridas
│   └── statistics/      Agregação por dia/semana/mês, calendário, faixa semanal
├── components/          Peças visuais reutilizáveis (ui, cards, charts, maps)
├── services/            Acesso ao "mundo externo": GPS, SQLite, arquivos, galeria/compartilhar
├── hooks/               Hooks genéricos (useFocusedQuery, useToday)
├── utils/               Funções puras: Haversine, formatação, datas, energia
├── constants/           Parâmetros do GPS, tabela de METs, nomes
├── types/               Tipos do domínio (TrackPoint, ActivitySummary...)
└── theme/               Cores, espaçamentos, tipografia, sombras
```

Regra principal: **telas não falam direto com bibliotecas nativas nem com SQL**. Elas usam hooks de `features/`,
que usam `services/` e funções puras de `utils/`.

### Banco de dados (SQLite)

- `profile`: uma linha (id = 1) com nickname, avatar e peso opcional.
- `activities`: uma linha por corrida (datas, duração, distância, velocidades, energia).
- `activity_points`: pontos GPS de cada corrida (`activity_id` → `activities.id`, `ON DELETE CASCADE`),
  com `segment` para separar os trechos entre pausas.
- Migrações versionadas por `PRAGMA user_version` em `services/database/migrations.ts`.

### GPS e filtros (`features/running/trackingEngine.ts`)

- Leituras com precisão pior que 25 m são descartadas.
- Saltos acima de 12 m/s (~43 km/h) são descartados.
- Deslocamentos menores que `max(3 m, metade do erro)` são tratados como oscilação; como a distância é medida
  a partir do último ponto aceito, passos reais pequenos não se perdem.
- Velocidade atual: média móvel exponencial da velocidade do GPS; cai a zero se não houver leituras por 6 s.
- Velocidade máxima: só após 20 s e com precisão ≤ 20 m.
- Energia: `MET × peso × horas` (Compendium of Physical Activities). **Sempre uma estimativa.**
- Privacidade: localização só durante a corrida, com o app aberto (tela mantida acesa), nada sai do aparelho.

## Meta semanal (opcional)

Em Perfil > "Meta semanal e lembretes" (ou no cartão da Início) você define:
quantas corridas por semana e a distância mínima de cada uma (ex.: 3 corridas de 5 km).

- **Corrida válida:** atingiu a distância mínima.
- **Bônus:** o que passar da distância mínima vira "km bônus"; corridas válidas além da meta são "corridas bônus".
- **Avisos (notificações locais, sem servidor):** lembrete diário no horário escolhido (atalhos 7h/12h/18h/20h ou "Outro" com a roleta de horário do iOS) até a meta da semana ser batida,
  e um aviso logo após salvar uma corrida válida / ao bater a meta. Funcionam no Expo Go.

## Desafios (pontos, níveis e conquistas)

Aba "Desafios": um joguinho calculado só a partir das corridas reais salvas no iPhone.

- **Pontos por corrida:** 10 + 10 por km.
- **Missões da semana** (renovam no domingo): correr 2 vezes, somar 10 km, uma corrida de 30 min, correr em 2 dias seguidos e, com meta, bater a meta semanal.
- **Conquistas** (uma vez só): primeira corrida, 5 km e 10 km de uma vez, 10/50 corridas, 50/100 km no total, 4 semanas seguidas, Madrugador, Coruja, Meta batida.
- **Níveis:** 100, 300, 600, 1000... pontos (Iniciante → Corredor → Corredor dedicado → Atleta → Lenda Run!).
- **Sequência:** semanas seguidas com pelo menos uma corrida (semanal, para não pressionar o descanso).

## Roteiro de testes no iPhone

1. Primeiro acesso: criar perfil com e sem avatar; fechar e abrir o app (deve ir direto para a Home).
2. GO!: negar a permissão e ver a orientação; permitir e aguardar o sinal ficar verde.
3. Correr/caminhar ao ar livre por alguns minutos; conferir distância e velocidade.
4. PAUSAR, andar um pouco, CONTINUAR: o mapa não deve ligar os dois trechos com uma reta e o tempo pausado não conta.
5. FINALIZAR: conferir o resumo, o enquadramento do mapa e os marcadores de início/chegada.
6. SALVAR IMAGEM (permissão de Fotos) e COMPARTILHAR (menu nativo).
7. Fechar o app totalmente, reabrir e conferir Histórico, detalhes e Progresso.
8. Apagar histórico no Perfil (com confirmação).

## Instalar o Run! no iPhone (EAS Build)

O Windows não compila apps iOS; o build é feito nos servidores da Expo (EAS). Requisitos:

- **Apple Developer Program** (US$ 99/ano). Com Apple ID gratuito não é possível instalar builds próprios via EAS.
- Conta Expo (a mesma do `npx expo login`).

Passo a passo:

1. `npm install -g eas-cli` e `eas login`
2. `eas build:configure` (vincula o projeto à sua conta; o `eas.json` já está pronto)
3. Registrar o iPhone: `eas device:create` → abra o link no iPhone e instale o perfil.
4. Gerar o build interno: `eas build --platform ios --profile preview`
   - O EAS pede login na conta Apple e cria certificados e o provisioning profile automaticamente.
5. Ao terminar, abra o link/QR code do build no iPhone e instale.
6. No iPhone (iOS 16+), ative **Ajustes > Privacidade e Segurança > Modo de Desenvolvedor** se for solicitado.

O perfil `production` serve para publicar via TestFlight/App Store (`eas build -p ios --profile production` e `eas submit -p ios`).
