import axios from 'axios';

/**
 * Clave de `localStorage` donde `authService` persiste la sesión activa del
 * flujo de login (objeto `UserSession` completo).
 */
export const SESSION_STORAGE_KEY = 'al_toque_session';

/** Clave legada usada por el flujo de registro para guardar solo el token. */
const LEGACY_TOKEN_STORAGE_KEY = 'authToken';

/**
 * Timeout por defecto de todas las llamadas al API.
 *
 * <p>El free tier de Render suspende el backend cuando no hay tráfico y el
 * spin-up tarda del orden de 50 a 60 segundos: con un timeout corto, el
 * primer request (por ejemplo el login) despertaba el servicio y cortaba a
 * los 10 s con un error de red. Un techo de 2 minutos deja margen para el
 * boot + request; los endpoints con archivos pesados ya ajustan su propio
 * timeout (60000 ms) por llamada.</p>
 */
export const DEFAULT_API_TIMEOUT_MS = 120000;

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: DEFAULT_API_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Caché en memoria del token para el flujo de registro. Evita un read a
 * `localStorage` en cada request y sobrevive a re-renders dentro de la sesión.
 */
let inMemoryToken: string | null = null;

/**
 * Establece (o limpia) el token activo usado por el flujo de registro.
 * Persiste también en `localStorage` para sobrevivir a recargas.
 */
export const setAuthToken = (token: string | null): void => {
  inMemoryToken = token;
  try {
    if (token) {
      window.localStorage.setItem(LEGACY_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Almacenamiento inaccesible: la sesión en memoria sigue vigente.
  }
};

/**
 * Lee el token de la sesión de login (`al_toque_session`) de forma defensiva:
 * `localStorage` puede estar inaccesible o contener un JSON corrupto, en cuyo
 * caso se retorna `null` sin propagar el error.
 */
function getSessionToken(): string | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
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
 * Resuelve el token vigente para inyectar en el interceptor. Prioriza la caché
 * en memoria, luego la clave legada del registro y finalmente la sesión de
 * login persistida. Nunca lanza: cualquier fallo de storage resulta en `null`.
 */
export const getAuthToken = (): string | null => {
  if (inMemoryToken) {
    return inMemoryToken;
  }

  try {
    const legacy =
      window.localStorage.getItem(LEGACY_TOKEN_STORAGE_KEY) ??
      window.localStorage.getItem('token');
    if (legacy && legacy.length > 0) {
      return legacy;
    }
  } catch {
    return null;
  }

  return getSessionToken();
};

/**
 * Interceptor de request: adjunta `Authorization: Bearer <token>` a todas las
 * peticiones salientes cuando exista una sesión activa, sin importar si provino
 * del registro (setAuthToken) o del login (sesión persistida).
 */
apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

export default apiClient;
