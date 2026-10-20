import axios from 'axios';

/**
 * Clave de `localStorage` donde `authService` persiste la sesión activa.
 * Se mantiene como constante compartida para que el interceptor de request
 * pueda inyectar el token sin crear una dependencia circular con el servicio.
 */
export const SESSION_STORAGE_KEY = 'al_toque_session';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Recupera el token JWT de la sesión almacenada de forma defensiva:
 * `localStorage` puede estar inaccesible (SSR, modo privado) o contener
 * un JSON corrupto, en cuyo caso se retorna `null` sin propagar el error.
 */
function getStoredToken(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }

    const token = (parsed as { token?: unknown }).token;
    return typeof token === 'string' && token.length > 0 ? token : null;
  } catch {
    return null;
  }
}

/**
 * Interceptor de request: adjunta `Authorization: Bearer <token>` a todas las
 * peticiones salientes cuando exista una sesión activa (Constitución I).
 */
apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

export default apiClient;
