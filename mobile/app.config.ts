import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Configuração dinâmica: parte do `app.json` e só acrescenta o que depende de variáveis de ambiente.
 *
 * O plugin do Google Sign-In exige o "iOS URL scheme", que vem do client ID criado no
 * Google Cloud. Sem `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` o plugin fica de fora (e o botão
 * do Google não aparece), assim o app continua compilando antes de o Google estar configurado.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const plugins = [...(config.plugins ?? [])];

  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (iosClientId) {
    // "123-abc.apps.googleusercontent.com" vira "com.googleusercontent.apps.123-abc".
    const id = iosClientId.replace(/\.apps\.googleusercontent\.com$/, '');
    plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme: `com.googleusercontent.apps.${id}` }]);
  }

  // Build para o Sideloadly (Apple ID gratuito): a Apple não libera o "Entrar com a Apple" para contas grátis.
  const ios =
    process.env.EXPO_PUBLIC_SIDELOAD_BUILD === '1' ? { ...config.ios, usesAppleSignIn: false } : config.ios;

  return { ...config, name: config.name ?? 'Run!', slug: config.slug ?? 'pace', ios, plugins };
};
