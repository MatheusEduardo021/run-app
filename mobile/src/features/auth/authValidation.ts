/** Mesmas regras da API, para avisar antes de enviar. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return 'Informe seu e-mail.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'E-mail inválido.';
  return null;
}

export function validatePassword(password: string, isRegister: boolean): string | null {
  if (!password) return 'Informe sua senha.';
  if (!isRegister) return null;
  if (password.length < PASSWORD_MIN_LENGTH) return `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  if (password.length > PASSWORD_MAX_LENGTH) return `A senha pode ter no máximo ${PASSWORD_MAX_LENGTH} caracteres.`;
  return null;
}
