import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

// En développement et en production (rewrite Vercel), l'API est servie sur la même origine : « /api ».
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  withCredentials: true,
  timeout: 30_000,
});

export const SESSION_EXPIRED_EVENT = 'campuslink:session-expired';

// ── Jeton CSRF (double soumission) : récupéré une fois, renvoyé dans X-CSRF-Token ─────────────
let csrfToken: string | null = null;
let csrfPending: Promise<string> | null = null;

async function fetchCsrf(): Promise<string> {
  const { data } = await axios.get<{ csrfToken: string }>(`${api.defaults.baseURL}/csrf`, { withCredentials: true });
  csrfToken = data.csrfToken;
  return csrfToken;
}

export function ensureCsrf(force = false): Promise<string> {
  if (!force && csrfToken) return Promise.resolve(csrfToken);
  csrfPending ??= fetchCsrf().finally(() => {
    csrfPending = null;
  });
  return csrfPending;
}

const SAFE = new Set(['get', 'head', 'options']);
const retried = new WeakSet<InternalAxiosRequestConfig>();

api.interceptors.request.use(async (config) => {
  if (!SAFE.has((config.method ?? 'get').toLowerCase())) {
    config.headers.set('X-CSRF-Token', await ensureCsrf());
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError<{ code?: string }>) => {
    const config = error.config;
    const code = error.response?.data?.code;
    // Jeton CSRF périmé (cookie expiré, serveur redémarré) : on le renouvelle et on rejoue UNE fois la requête.
    if (config && error.response?.status === 403 && code === 'CSRF_INVALID' && !retried.has(config)) {
      retried.add(config);
      config.headers.set('X-CSRF-Token', await ensureCsrf(true));
      return api.request(config);
    }
    if (error.response?.status === 401 && code === 'SESSION_EXPIRED') {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

export function resetCsrf(): void {
  csrfToken = null;
}

// Message lisible pour l'utilisateur à partir de n'importe quelle erreur.
export function getErrorMessage(error: unknown, fallback = 'Une erreur est survenue. Réessaie dans un instant.'): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    if (!error.response) return 'Impossible de joindre le serveur. Vérifie ta connexion.';
    return error.response.data?.error ?? fallback;
  }
  return fallback;
}

export function getErrorCode(error: unknown): string | undefined {
  return axios.isAxiosError<{ code?: string }>(error) ? error.response?.data?.code : undefined;
}
