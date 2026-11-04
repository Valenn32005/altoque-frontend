import axios from 'axios';
import type { AuthSanctionErrorPayload } from '../types/auth';

/**
 * Clave de `localStorage` donde `authService` persiste la sesión activa del
 * flujo de login (objeto `UserSession` completo).
 */
export const SESSION_STORAGE_KEY = 'al_toque_session';

/** Clave de `sessionStorage` para el aviso flash de sanción en el modal de login. */
export const SANCTION_NOTICE_STORAGE_KEY = 'al_toque_sanction_notice';

/** Nombre del evento global emitido cuando la API detecta que la cuenta está sancionada. */
export const SANCTION_EVENT_NAME = 'al_toque:account_sanctioned';

let isSanctionHandling = false;
let sanctionListenerCount = 0;

/** Reinicia el semáforo de idempotencia del manejo de sanciones. */
export function resetSanctionHandling(): void {
  isSanctionHandling = false;
}

/**
 * Registra un suscriptor para el evento de cuenta sancionada.
 * Retorna la función para dar de baja la suscripción.
 */
export function registerSanctionListener(
  listener: (payload: AuthSanctionErrorPayload) => void,
): () => void {
  sanctionListenerCount++;
  const handler = (event: Event) => {
    const customEvent = event as CustomEvent<AuthSanctionErrorPayload>;
    listener(customEvent.detail);
  };
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener(SANCTION_EVENT_NAME, handler);
  }
  return () => {
    sanctionListenerCount = Math.max(0, sanctionListenerCount - 1);
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener(SANCTION_EVENT_NAME, handler);
    }
  };
}

/** Retorna la cantidad actual de listeners de sanción activos (útil para tests). */
export function getSanctionListenerCount(): number {
  return sanctionListenerCount;
}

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

/**
 * Interceptor de response: detecta códigos de sanción 403 (ACCOUNT_BANNED /
 * ACCOUNT_RESTRICTED) fuera de los endpoints de login, guardando el aviso
 * flash en sessionStorage y emitiendo el evento global al_toque:account_sanctioned.
 * Opera de forma idempotente ante ráfagas concurrentes y provee un respaldo
 * determinista si no hay listeners de React registrados.
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 403) {
      const url = error.config?.url ?? '';
      if (!url.includes('/api/v1/login')) {
        const data = error.response.data;
        if (data && typeof data === 'object') {
          const code = (data as { code?: unknown }).code;
          if (code === 'ACCOUNT_BANNED' || code === 'ACCOUNT_RESTRICTED') {
            if (!isSanctionHandling) {
              isSanctionHandling = true;
              const rawMessage = (data as { message?: unknown }).message;
              const rawEndsAt = (data as { endsAt?: unknown }).endsAt;
              const payload: AuthSanctionErrorPayload = {
                code,
                message: typeof rawMessage === 'string' ? rawMessage : '',
                endsAt: typeof rawEndsAt === 'string' ? rawEndsAt : undefined,
              };

              try {
                if (typeof window !== 'undefined' && window.sessionStorage) {
                  window.sessionStorage.setItem(
                    SANCTION_NOTICE_STORAGE_KEY,
                    JSON.stringify(payload),
                  );
                }
              } catch {
                // Almacenamiento inaccesible
              }

              if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
                window.dispatchEvent(
                  new CustomEvent<AuthSanctionErrorPayload>(SANCTION_EVENT_NAME, {
                    detail: payload,
                  }),
                );
              }

              if (sanctionListenerCount === 0) {
                try {
                  if (typeof window !== 'undefined' && window.localStorage) {
                    window.localStorage.removeItem(SESSION_STORAGE_KEY);
                  }
                } catch {
                  // ignore
                }
                setAuthToken(null);
                if (typeof window !== 'undefined' && window.location?.assign) {
                  window.location.assign('/login');
                }
              }
            }
          }
        }
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;
