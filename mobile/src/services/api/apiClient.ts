import Constants from 'expo-constants';

/**
 * Cliente HTTP da API de login (pasta `api/` do repositório).
 *
 * Endereço da API:
 * 1. `EXPO_PUBLIC_API_URL`, se definido (ex.: https://api.seudominio.com);
 * 2. em desenvolvimento, o mesmo IP do PC que roda o `expo start`, porta 3000
 *    (assim o iPhone no mesmo Wi-Fi acha a API sem configurar nada);
 * 3. por último, http://localhost:3000.
 */
const API_PORT = 3000;

function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, '');

  const hostUri = Constants.expoConfig?.hostUri; // ex.: "192.168.0.10:8081"
  const host = hostUri?.split(':')[0];
  if (host) return `http://${host}:${API_PORT}`;

  return `http://localhost:${API_PORT}`;
}

export const API_BASE_URL = resolveBaseUrl();

/** Erro vindo da API (status HTTP + mensagem em português do servidor). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** A API não respondeu (servidor desligado, sem internet, IP errado...). */
export class NetworkError extends Error {
  constructor() {
    // Em desenvolvimento, mostra o endereço tentado: o erro mais comum é a API não estar rodando.
    super(
      __DEV__
        ? `Não foi possível falar com a API em ${API_BASE_URL}. Ela está rodando? (cd api; cargo run)`
        : 'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.',
    );
    this.name = 'NetworkError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  token?: string | null;
};

const TIMEOUT_MS = 15_000;

export async function apiRequest<T>(path: string, { method = 'GET', body, token }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new NetworkError();
  } finally {
    clearTimeout(timer);
  }

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Erro ${response.status}`;
    throw new ApiError(response.status, message);
  }
  return data as T;
}
