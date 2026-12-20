/**
 * Alerta com botões. No celular é o Alert nativo do React Native; na prévia web
 * (`index.web.ts`) vira a caixa de confirmação do navegador, porque lá o Alert
 * do React Native não faz nada (e botões como "Sair da conta" pareciam quebrados).
 */
export { Alert } from 'react-native';
