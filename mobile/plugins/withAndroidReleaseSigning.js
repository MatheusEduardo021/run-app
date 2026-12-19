// Plugin de configuração do Expo: assina o APK de release com a chave fixa do Run!.
//
// O Android só instala uma atualização por cima do app se ela tiver a MESMA assinatura.
// Sem isso, o projeto gerado assina com a chave de debug, que muda a cada build no GitHub,
// e seria preciso desinstalar o app (perdendo as corridas) a cada versão nova.
//
// A chave vem de variáveis de ambiente (definidas no workflow a partir dos secrets):
//   RUN_KEYSTORE_FILE      caminho do arquivo .p12
//   RUN_KEYSTORE_PASSWORD  senha
// Sem elas (ex.: build local), continua com a chave de debug, como antes.
const { withAppBuildGradle } = require('expo/config-plugins');

const RELEASE_SIGNING = `
        release {
            if (System.getenv('RUN_KEYSTORE_FILE')) {
                storeFile file(System.getenv('RUN_KEYSTORE_FILE'))
                storePassword System.getenv('RUN_KEYSTORE_PASSWORD')
                keyAlias 'run'
                keyPassword System.getenv('RUN_KEYSTORE_PASSWORD')
                storeType 'pkcs12'
            }
        }`;

module.exports = function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    if (config.modResults.language !== 'groovy') {
      throw new Error('withAndroidReleaseSigning: build.gradle em Kotlin não é suportado.');
    }
    let gradle = config.modResults.contents;
    if (gradle.includes("System.getenv('RUN_KEYSTORE_FILE')")) return config;

    // 1. Acrescenta a configuração "release" dentro de signingConfigs { ... }.
    if (!/signingConfigs\s*\{/.test(gradle)) throw new Error('withAndroidReleaseSigning: signingConfigs não encontrado.');
    gradle = gradle.replace(/signingConfigs\s*\{/, (match) => `${match}${RELEASE_SIGNING}`);

    // 2. No buildType release, usa essa configuração quando a chave estiver disponível.
    const releaseBlock = /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;
    if (!releaseBlock.test(gradle)) throw new Error('withAndroidReleaseSigning: buildType release não encontrado.');
    gradle = gradle.replace(
      releaseBlock,
      "$1signingConfig System.getenv('RUN_KEYSTORE_FILE') ? signingConfigs.release : signingConfigs.debug",
    );

    config.modResults.contents = gradle;
    return config;
  });
};
