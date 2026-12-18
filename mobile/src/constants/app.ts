export const APP_NAME = 'Run!';
export const DATABASE_NAME = 'pace.db';
export const LOCALE = 'pt-BR';

/**
 * Build instalado pelo Sideloadly com um Apple ID gratuito (sem assinatura paga).
 * Nele o "Entrar com a Apple" não funciona: a Apple só libera esse recurso para contas pagas.
 */
export const IS_SIDELOAD_BUILD = process.env.EXPO_PUBLIC_SIDELOAD_BUILD === '1';
