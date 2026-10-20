import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';

/** Evento interno que traslada la credencial de GIS al handler React. */
export const GOOGLE_CREDENTIAL_EVENT = 'google-credential';
/** Evento interno que traslada una cancelación/fallo de GIS al handler React. */
export const GOOGLE_ERROR_EVENT = 'google-error';

export interface GoogleLoginButtonProps {
  /** Callback ejecutado tras el procesamiento exitoso en backend. */
  onSuccess?: () => void;
  /** Callback ante errores de autenticación con Google o backend. */
  onError?: (error: Error) => void;
  /** Texto del botón. */
  text?: 'signin_with' | 'signup_with' | 'continue_with';
  /** Ancho del botón. */
  width?: string;
  /** Deshabilita el botón si otra operación está en curso. */
  disabled?: boolean;
}

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

/** Tipado mínimo del SDK de Google Identity Services que consumimos. */
interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }) => void;
  prompt: (listener?: (notification: unknown) => void) => void;
}

type GoogleWindow = Window & {
  google?: {
    accounts?: {
      id?: GoogleAccountsId;
    };
  };
};

/**
 * Carga asíncrona del script de Google Identity Services (una sola vez).
 * Resuelve `null` si la carga falla para que el botón degrade a modo simulado.
 */
function loadGisScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Entorno sin DOM'));
      return;
    }
    if (document.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`)) {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('No se pudo cargar Google Identity Services'));
    document.head.appendChild(script);
  });
}

/**
 * Botón de inicio de sesión federado con Google.
 *
 * Cuando `VITE_GOOGLE_CLIENT_ID` está configurado carga GIS y delega el
 * `idToken` a `AuthContext.loginWithGoogle`. Si no lo está, opera en modo
 * simulado/informativo para no bloquear el desarrollo local.
 */
export function GoogleLoginButton({
  onSuccess,
  onError,
  text = 'continue_with',
  width = '100%',
  disabled = false,
}: GoogleLoginButtonProps) {
  const { loginWithGoogle, isAuthenticating } = useAuth();
  const [isGisReady, setIsGisReady] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '';
  const isSimulatedMode = clientId.length === 0;

  const labelByText: Record<NonNullable<GoogleLoginButtonProps['text']>, string> = {
    continue_with: 'Continuar con Google',
    signin_with: 'Iniciar sesión con Google',
    signup_with: 'Registrarse con Google',
  };

  const handleCredential = useCallback(
    async (credential: string | undefined) => {
      if (!credential) {
        const error = new Error('Google no devolvió una credencial válida');
        onError?.(error);
        return;
      }

      setIsProcessing(true);
      try {
        await loginWithGoogle(credential);
        onSuccess?.();
      } catch (error) {
        const normalized = error instanceof Error ? error : new Error('Error desconocido de Google');
        onError?.(normalized);
      } finally {
        setIsProcessing(false);
      }
    },
    [loginWithGoogle, onError, onSuccess],
  );

  const handleError = useCallback(
    (message: string) => {
      onError?.(new Error(message));
    },
    [onError],
  );

  // Puente entre los eventos nativos de GIS y los handlers de React.
  useEffect(() => {
    const button = buttonRef.current;
    if (!button) {
      return;
    }

    const onCredentialEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ credential?: string }>).detail;
      void handleCredential(detail?.credential);
    };
    const onErrorEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ error?: string }>).detail;
      handleError(detail?.error ?? 'Autenticación con Google cancelada');
    };

    button.addEventListener(GOOGLE_CREDENTIAL_EVENT, onCredentialEvent);
    button.addEventListener(GOOGLE_ERROR_EVENT, onErrorEvent);
    return () => {
      button.removeEventListener(GOOGLE_CREDENTIAL_EVENT, onCredentialEvent);
      button.removeEventListener(GOOGLE_ERROR_EVENT, onErrorEvent);
    };
  }, [handleCredential, handleError]);

  // Inicialización del SDK de GIS cuando hay client_id configurado.
  useEffect(() => {
    if (isSimulatedMode) {
      return;
    }

    let isMounted = true;

    loadGisScript()
      .then(() => {
        const gis = (window as GoogleWindow).google?.accounts?.id;
        if (!isMounted || !gis) {
          return;
        }
        gis.initialize({
          client_id: clientId,
          callback: (response) => void handleCredential(response.credential),
        });
        setIsGisReady(true);
      })
      .catch(() => {
        if (isMounted) {
          handleError('No fue posible cargar Google Identity Services');
        }
      });

    return () => {
      isMounted = false;
    };
  }, [clientId, handleCredential, handleError, isSimulatedMode]);

  const isBusy = disabled || isProcessing || isAuthenticating;

  return (
    <div className="w-full" style={{ maxWidth: width }}>
      <button
        ref={buttonRef}
        type="button"
        disabled={isBusy}
        onClick={() => {
          if (isSimulatedMode) {
            handleError(
              'El inicio de sesión con Google no está configurado en este entorno (VITE_GOOGLE_CLIENT_ID vacío).',
            );
            return;
          }
          (window as GoogleWindow).google?.accounts?.id?.prompt();
        }}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.06 12.25c0-.85-.08-1.67-.22-2.45H12v4.64h6.2a5.3 5.3 0 0 1-2.3 3.48v2.89h3.72c2.18-2 3.44-4.96 3.44-8.56z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.1 0 5.7-1.03 7.62-2.79l-3.72-2.89c-1.03.69-2.35 1.1-3.9 1.1-3 0-5.54-2.02-6.45-4.74H1.7v2.98A11.99 11.99 0 0 0 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.55 14.68a7.2 7.2 0 0 1 0-4.6V7.1H1.7a12 12 0 0 0 0 10.56l3.85-2.98z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.69 0 3.2.58 4.4 1.72l3.29-3.29C17.7 1.2 15.1 0 12 0 7.34 0 3.3 2.67 1.7 7.1l3.85 2.98C6.46 7.36 9 4.75 12 4.75z"
          />
        </svg>
        {isProcessing || isAuthenticating ? 'Conectando...' : labelByText[text]}
      </button>

      {isSimulatedMode && (
        <p className="mt-1 text-center text-xs text-gray-400" data-testid="google-simulated-hint">
          Google no está configurado (VITE_GOOGLE_CLIENT_ID vacío).
        </p>
      )}

      {!isSimulatedMode && !isGisReady && (
        <p className="mt-1 text-center text-xs text-gray-400">Preparando Google...</p>
      )}
    </div>
  );
}
