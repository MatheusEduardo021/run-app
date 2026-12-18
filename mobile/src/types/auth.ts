/** Usuário da conta na API (não confundir com o perfil local de corrida). */
export type AuthUser = {
  id: number;
  /** Pode faltar em contas da Apple que não compartilharam o e-mail. */
  email: string | null;
  name: string | null;
  created_at: string;
};

/** Resposta de todos os logins (senha, Google, Apple). */
export type TokenResponse = {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  user: AuthUser;
};

/** Sessão guardada no aparelho. */
export type Session = {
  token: string;
  user: AuthUser;
};
