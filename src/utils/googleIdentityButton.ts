export interface GoogleCredentialResponse {
  credential?: string;
}

export interface GoogleMomentNotification {
  isNotDisplayed?: () => boolean;
  isSkippedMoment?: () => boolean;
  isDismissedMoment?: () => boolean;
  getNotDisplayedReason?: () => string;
  getSkippedReason?: () => string;
}

export interface GoogleButtonOptions {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  width?: string;
  logo_alignment?: 'left' | 'center';
}

export interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (parent: HTMLElement, options: GoogleButtonOptions) => void;
  prompt: (listener?: (notification: GoogleMomentNotification) => void) => void;
  cancel?: () => void;
}

export type GoogleWindow = Window & {
  google?: {
    accounts?: {
      id?: GoogleAccountsId;
    };
  };
};

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

let googleScriptPromise: Promise<void> | null = null;

export function getGoogleAccountsId(): GoogleAccountsId | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return (window as GoogleWindow).google?.accounts?.id ?? null;
}

/**
 * Carga el SDK de Google Identity Services una sola vez. Si el script ya está
 * en el DOM espera a que termine de cargar en lugar de asumir que está listo.
 */
export function loadGoogleScript(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Google Identity Services no está disponible.'));
  }

  if (getGoogleAccountsId()) {
    return Promise.resolve();
  }

  if (googleScriptPromise) {
    return googleScriptPromise;
  }

  googleScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`,
    );
    if (existing) {
      if (getGoogleAccountsId()) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('No se pudo cargar Google.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = 'true';
    script.onload = () => resolve();
    script.onerror = () => {
      googleScriptPromise = null;
      reject(new Error('No se pudo cargar Google.'));
    };
    document.head.appendChild(script);
  });

  return googleScriptPromise;
}

/**
 * Renderiza el botón oficial de Google dentro de `parent`. Devuelve el elemento
 * clickeable cuando el SDK lo expone; si no, devuelve `null`.
 */
export function renderGoogleButton(
  parent: HTMLElement,
  options: GoogleButtonOptions,
): HTMLElement | null {
  const googleId = getGoogleAccountsId();
  if (!googleId) {
    return null;
  }

  parent.replaceChildren();
  googleId.renderButton(parent, options);
  return parent.querySelector<HTMLElement>('[role="button"], button');
}

/**
 * Dispara el flujo del botón oficial renderizado. Google no ofrece una API para
 * iniciar el popup desde un botón propio, así que reutilizamos su botón.
 */
export function clickRenderedGoogleButton(parent: HTMLElement | null): boolean {
  const button = parent?.querySelector<HTMLElement>('[role="button"], button');
  if (!button) {
    return false;
  }
  button.click();
  return true;
}

/**
 * Traduce los motivos de Google a un mensaje accionable. Devuelve `null` cuando
 * el momento no aporta información útil (el componente usa su propio mensaje).
 */
export function getGoogleMomentIssue(
  notification: GoogleMomentNotification | null | undefined,
): string | null {
  if (!notification) {
    return null;
  }

  if (notification.isNotDisplayed?.()) {
    switch (notification.getNotDisplayedReason?.()) {
      case 'unregistered_origin':
        return 'El origen de esta página no está autorizado en Google Cloud Console.';
      case 'invalid_client':
        return 'El Client ID de Google no es válido.';
      case 'missing_client_id':
        return 'Falta configurar VITE_GOOGLE_CLIENT_ID.';
      case 'secure_http_required':
        return 'Google requiere HTTPS o localhost para iniciar sesión.';
      case 'browser_not_supported':
        return 'Este navegador no soporta el inicio de sesión con Google.';
      case 'suppressed_by_user':
        return 'El navegador bloqueó el inicio de sesión con Google. Habilitá las ventanas emergentes e intentá de nuevo.';
      case 'opt_out_or_no_session':
        return 'No hay una sesión de Google activa en el navegador.';
      default:
        return null;
    }
  }

  if (notification.isSkippedMoment?.() && notification.getSkippedReason?.() === 'issuing_failed') {
    return 'Google no pudo emitir la credencial. Intentá nuevamente.';
  }

  return null;
}
