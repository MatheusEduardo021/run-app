/** Perfil local do usuário (existe no máximo um por aparelho). */
export type UserProfile = {
  nickname: string;
  /** Caminho (file://) da foto salva na pasta do app, ou null. */
  avatarUri: string | null;
  /** Peso opcional, usado só para melhorar a estimativa de energia. */
  weightKg: number | null;
};

export type ProfileInput = UserProfile;
