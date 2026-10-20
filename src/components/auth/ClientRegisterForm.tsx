import { useEffect, useId, useState } from 'react';
import type { ClipboardEvent, FormEvent } from 'react';
import type {
  ApiErrorResponse,
  RegisterClientRequest,
  RegisterGoogleRequest,
} from '../../types/auth';
import { hasResendVerificationAvailable } from '../../types/auth';
import { getAuthErrorCode } from '../../services/authService';
import { mapClientRegistrationError } from '../../utils/authErrorMessages';
import { sanitizeDni, validateDni } from '../../utils/dni';
import { decodeGoogleIdToken } from '../../utils/googleIdentity';
import { PasswordRequirementList } from './PasswordRequirementList';

export interface ClientRegisterFormProps {
  onSubmit: (values: RegisterClientRequest) => Promise<void>;
  onGoogleSubmit: (values: RegisterGoogleRequest) => Promise<void>;
  onResendVerification?: (email: string) => Promise<void>;
  onClearServerError?: () => void;
  isLoading?: boolean;
  serverError?: ApiErrorResponse | null;
}

type FieldName = 'full_name' | 'email' | 'password' | 'dni';
type FieldErrors = Partial<Record<FieldName, string>>;
type GoogleStatus = 'idle' | 'authorizing' | 'ready' | 'expired' | 'unavailable' | 'error';
type Notice = { type: 'info' | 'error'; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SECONDS = 30;
const GOOGLE_AUTOCOMPLETE_NOTICE =
  'Completá contraseña y DNI para terminar tu registro. El nombre y el email de Google no se pueden editar.';
const GOOGLE_UNAVAILABLE_NOTICE =
  'El registro con Google no está disponible en este entorno. Podés crear tu cuenta con email.';
const GOOGLE_GENERIC_ERROR =
  'No pudimos completar el registro con Google. Intentá nuevamente o continuá con email.';
const GOOGLE_CANCELLED =
  'No se completó el acceso con Google. Podés intentarlo nuevamente o continuar con email.';
const GOOGLE_TOKEN_EXPIRED =
  'El acceso con Google venció o no es válido. Volvé a tocar «Registrarme con Google» para renovarlo; no se perdió nada de lo que completaste.';

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleMomentNotification {
  isNotDisplayed?: () => boolean;
  isSkippedMoment?: () => boolean;
  isDismissedMoment?: () => boolean;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  prompt: (callback?: (notification: GoogleMomentNotification) => void) => void;
}

type GoogleWindow = Window & {
  google?: {
    accounts?: {
      id?: GoogleAccountsId;
    };
  };
};

let googleScriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Identity Services no está disponible.'));
  }

  if ((window as GoogleWindow).google?.accounts?.id) {
    return Promise.resolve();
  }

  if (googleScriptPromise) {
    return googleScriptPromise;
  }

  googleScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-google-gsi]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('No se pudo cargar Google.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('No se pudo cargar Google.'));
    document.head.appendChild(script);
  });

  return googleScriptPromise;
}

function validateName(value: string): string {
  return value.trim().length >= 2
    ? ''
    : 'El nombre completo debe tener al menos 2 caracteres.';
}

function validateEmail(value: string): string {
  return EMAIL_RE.test(value.trim()) ? '' : 'Ingresá un correo electrónico válido.';
}

function validatePassword(value: string): string {
  if (value.length < 8 || value.length > 20) {
    return 'La contraseña debe tener entre 8 y 20 caracteres.';
  }
  if (!/[A-Z]/.test(value)) {
    return 'La contraseña debe incluir al menos una letra mayúscula.';
  }
  if (!/[a-z]/.test(value)) {
    return 'La contraseña debe incluir al menos una letra minúscula.';
  }
  if (!/^[A-Za-z0-9/#$%]+$/.test(value)) {
    return 'La contraseña solo admite letras, números y los caracteres / # $ %.';
  }
  if (!/[/#$%]/.test(value)) {
    return 'La contraseña debe incluir al menos un carácter especial (/ # $ %).';
  }
  return '';
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="spin" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function ClientRegisterForm({
  onSubmit,
  onGoogleSubmit,
  onResendVerification,
  onClearServerError,
  isLoading = false,
  serverError = null,
}: ClientRegisterFormProps) {
  const idPrefix = useId();
  const [values, setValues] = useState<RegisterClientRequest>({
    full_name: '',
    email: '',
    password: '',
    dni: '',
  });
  const [touched, setTouched] = useState<Record<FieldName, boolean>>({
    full_name: false,
    email: false,
    password: false,
    dni: false,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [localFormError, setLocalFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<{
    type: 'ok' | 'error';
    message: string;
  } | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [method, setMethod] = useState<'email' | 'google'>('email');
  const [googleStatus, setGoogleStatus] = useState<GoogleStatus>('idle');
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [identityLocked, setIdentityLocked] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<Notice | null>(null);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '';
  const isGoogleConfigured = Boolean(googleClientId);
  const isBusy = isLoading || isSubmitting;
  const isAuthorizing = googleStatus === 'authorizing';
  const requiresGoogleReauth = method === 'google' && googleStatus === 'expired';
  const isIdentityLocked = method === 'google' && identityLocked;

  const errorMapping = serverError ? mapClientRegistrationError(serverError) : null;
  const resendAvailable = hasResendVerificationAvailable(serverError);
  const isDuplicateEmail = Boolean(errorMapping?.isDuplicateEmail);

  useEffect(() => {
    if (!serverError) {
      return;
    }

    const mapping = mapClientRegistrationError(serverError);
    const fieldErrors: FieldErrors = {};
    (['full_name', 'email', 'password', 'dni'] as const).forEach((field) => {
      if (mapping.fieldErrors[field]) {
        fieldErrors[field] = mapping.fieldErrors[field];
      }
    });

    if (Object.keys(fieldErrors).length > 0) {
      setErrors((current) => ({ ...current, ...fieldErrors }));
    }

    if (mapping.requiresGoogleReauth) {
      setMethod('google');
      setGoogleStatus('expired');
      setGoogleToken(null);
      setIdentityLocked(true);
      setGoogleNotice(null);
    } else if (mapping.isGoogleNotConfigured) {
      setMethod('email');
      setGoogleStatus('unavailable');
      setGoogleToken(null);
      setIdentityLocked(false);
      setGoogleNotice(null);
    }
  }, [serverError]);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const updateField = (field: FieldName, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setLocalFormError(null);
    if (touched[field]) {
      const message =
        field === 'full_name'
          ? validateName(value)
          : field === 'email'
            ? validateEmail(value)
            : field === 'password'
              ? validatePassword(value)
              : validateDni(value);
      setErrors((current) => ({ ...current, [field]: message }));
    }
  };

  const handleBlur = (field: FieldName) => {
    setTouched((current) => ({ ...current, [field]: true }));
    const message =
      field === 'full_name'
        ? validateName(values.full_name)
        : field === 'email'
          ? validateEmail(values.email)
          : field === 'password'
            ? validatePassword(values.password)
            : validateDni(values.dni);
    setErrors((current) => ({ ...current, [field]: message }));
  };

  const handleDniChange = (value: string) => {
    updateField('dni', sanitizeDni(value));
  };

  const handleDniPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData?.getData('text') ?? '';
    if (!pasted) {
      return;
    }

    event.preventDefault();
    const input = event.currentTarget;
    const start = input.selectionStart ?? values.dni.length;
    const end = input.selectionEnd ?? start;
    const next = sanitizeDni(
      `${values.dni.slice(0, start)}${pasted}${values.dni.slice(end)}`,
    );
    updateField('dni', next);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: FieldErrors = {
      full_name: validateName(values.full_name),
      email: validateEmail(values.email),
      password: validatePassword(values.password),
      dni: validateDni(values.dni),
    };

    setTouched({ full_name: true, email: true, password: true, dni: true });
    setErrors(nextErrors);
    setResendFeedback(null);
    setLocalFormError(null);
    onClearServerError?.();

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    if (method === 'google' && !googleToken) {
      setGoogleStatus('expired');
      setLocalFormError(GOOGLE_TOKEN_EXPIRED);
      return;
    }

    setIsSubmitting(true);
    try {
      if (method === 'google' && googleToken) {
        await onGoogleSubmit({
          id_token: googleToken,
          dni: sanitizeDni(values.dni),
          password: values.password,
        });
      } else {
        await onSubmit({
          full_name: values.full_name.trim(),
          email: values.email.trim(),
          password: values.password,
          dni: sanitizeDni(values.dni),
        });
      }
    } catch {
      // La página es responsable de mapear el error a `serverError`.
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!onResendVerification || isResending || cooldown > 0) {
      return;
    }

    setIsResending(true);
    setResendFeedback(null);

    try {
      await onResendVerification(values.email.trim());
      setResendFeedback({
        type: 'ok',
        message: 'Te enviamos un nuevo correo de verificación. Revisá tu bandeja de entrada.',
      });
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      const code = getAuthErrorCode(error);
      if (code === 'TOO_MANY_RESENDS') {
        setResendFeedback({
          type: 'error',
          message:
            'Alcanzaste el límite de reenvíos. Esperá unos minutos antes de intentar de nuevo.',
        });
      } else if (code === 'ACCOUNT_ALREADY_VERIFIED') {
        setResendFeedback({
          type: 'error',
          message: 'La cuenta ya está activa. No es necesario reenviar la verificación.',
        });
      } else {
        setResendFeedback({
          type: 'error',
          message:
            mapClientRegistrationError(error).formError ??
            'No pudimos reenviar la verificación. Intentá nuevamente.',
        });
      }
    } finally {
      setIsResending(false);
    }
  };

  const handleGoogleClick = async () => {
    if (!isGoogleConfigured || isAuthorizing || isBusy) {
      return;
    }

    setGoogleStatus('authorizing');
    setGoogleNotice(null);
    setLocalFormError(null);
    onClearServerError?.();

    try {
      await loadGoogleScript();
      const googleId = (window as GoogleWindow).google?.accounts?.id;
      if (!googleId) {
        throw new Error('Google Identity Services no está disponible.');
      }

      googleId.initialize({
        client_id: googleClientId,
        callback: (response) => {
          const identity = decodeGoogleIdToken(response.credential);
          if (!identity) {
            setGoogleStatus('error');
            setGoogleNotice({ type: 'error', message: GOOGLE_GENERIC_ERROR });
            return;
          }

          setMethod('google');
          setGoogleStatus('ready');
          setGoogleToken(response.credential);
          setIdentityLocked(true);
          setGoogleNotice({ type: 'info', message: GOOGLE_AUTOCOMPLETE_NOTICE });
          setValues((current) => ({
            ...current,
            full_name: identity.full_name,
            email: identity.email,
          }));
          setErrors((current) => ({
            ...current,
            full_name: undefined,
            email: undefined,
          }));
        },
      });

      googleId.prompt((moment) => {
        if (
          moment?.isNotDisplayed?.() ||
          moment?.isSkippedMoment?.() ||
          moment?.isDismissedMoment?.()
        ) {
          setGoogleStatus((current) => (current === 'ready' ? current : 'idle'));
          setGoogleNotice({ type: 'info', message: GOOGLE_CANCELLED });
        }
      });
    } catch {
      setGoogleStatus('error');
      setGoogleNotice({ type: 'error', message: GOOGLE_GENERIC_ERROR });
    }
  };

  const nameErrorId = `${idPrefix}-name-error`;
  const emailErrorId = `${idPrefix}-email-error`;
  const passwordErrorId = `${idPrefix}-password-error`;
  const dniErrorId = `${idPrefix}-dni-error`;
  const dniHintId = `${idPrefix}-dni-hint`;

  const displayedFormError = localFormError ?? errorMapping?.formError ?? null;
  const showFormError = Boolean(displayedFormError) && !isDuplicateEmail;
  const errorIsInfo = errorMapping?.isGoogleNotConfigured ?? false;

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2>Registro de cliente</h2>
      <p className="sub">
        Creá tu cuenta para publicar solicitudes y contratar profesionales.
      </p>

      <button
        type="button"
        className="gbtn"
        onClick={handleGoogleClick}
        disabled={!isGoogleConfigured || isAuthorizing || isBusy}
      >
        {isAuthorizing ? <Spinner /> : <GoogleIcon />}
        {isAuthorizing ? 'Conectando con Google...' : 'Registrarme con Google'}
      </button>

      {!isGoogleConfigured && (
        <p className="note" role="status">
          {GOOGLE_UNAVAILABLE_NOTICE}
        </p>
      )}

      {isGoogleConfigured && googleNotice && (
        <p
          className={googleNotice.type === 'error' ? 'err' : 'note'}
          role={googleNotice.type === 'error' ? 'alert' : 'status'}
        >
          {googleNotice.message}
        </p>
      )}

      <div className="or">
        <span>o completá tus datos</span>
      </div>

      <label className="fl" htmlFor={`${idPrefix}-full-name`}>
        {isIdentityLocked ? 'Nombre de tu cuenta de Google' : 'Nombre completo'}
        <input
          id={`${idPrefix}-full-name`}
          type="text"
          name="full_name"
          value={values.full_name}
          onChange={(event) => updateField('full_name', event.target.value)}
          onBlur={() => handleBlur('full_name')}
          placeholder="Ej: Martín Gómez"
          autoComplete="name"
          readOnly={isIdentityLocked}
          aria-readonly={isIdentityLocked ? 'true' : undefined}
          aria-label="Nombre completo"
          aria-invalid={Boolean(errors.full_name)}
          aria-describedby={errors.full_name ? nameErrorId : undefined}
        />
      </label>
      {errors.full_name && (
        <p className="err" id={nameErrorId} role="alert">
          {errors.full_name}
        </p>
      )}

      <label className="fl" htmlFor={`${idPrefix}-email`}>
        {isIdentityLocked ? 'Email de tu cuenta de Google' : 'Email'}
        <input
          id={`${idPrefix}-email`}
          type="email"
          name="email"
          value={values.email}
          onChange={(event) => updateField('email', event.target.value)}
          onBlur={() => handleBlur('email')}
          placeholder="nombre@email.com"
          autoComplete="email"
          readOnly={isIdentityLocked}
          aria-readonly={isIdentityLocked ? 'true' : undefined}
          aria-label="Email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? emailErrorId : undefined}
        />
      </label>
      {errors.email && !isDuplicateEmail && (
        <p className="err" id={emailErrorId} role="alert">
          {errors.email}
        </p>
      )}

      <label className="fl" htmlFor={`${idPrefix}-password`}>
        Contraseña
        <input
          id={`${idPrefix}-password`}
          type={showPassword ? 'text' : 'password'}
          name="password"
          value={values.password}
          onChange={(event) => updateField('password', event.target.value)}
          onBlur={() => handleBlur('password')}
          placeholder="••••••••"
          autoComplete="new-password"
          aria-label="Contraseña"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? passwordErrorId : undefined}
        />
      </label>

      <p className="hint">
        De 8 a 20 caracteres, con al menos una mayúscula, una minúscula y un carácter especial
        (/ # $ %).
      </p>

      <PasswordRequirementList password={values.password} />

      <label className="showpw">
        <input
          type="checkbox"
          checked={showPassword}
          onChange={(event) => setShowPassword(event.target.checked)}
        />
        Mostrar contraseña
      </label>

      {errors.password && (
        <p className="err" id={passwordErrorId} role="alert">
          {errors.password}
        </p>
      )}

      <label className="fl" htmlFor={`${idPrefix}-dni`}>
        DNI
        <input
          id={`${idPrefix}-dni`}
          type="text"
          name="dni"
          value={values.dni}
          onChange={(event) => handleDniChange(event.target.value)}
          onPaste={handleDniPaste}
          onBlur={() => handleBlur('dni')}
          placeholder="12345678"
          inputMode="numeric"
          autoComplete="off"
          maxLength={20}
          aria-label="DNI"
          aria-invalid={Boolean(errors.dni)}
          aria-describedby={errors.dni ? `${dniErrorId} ${dniHintId}` : dniHintId}
        />
      </label>
      <p className="hint" id={dniHintId}>
        Ingresá 7 u 8 números, sin puntos ni espacios.
      </p>
      {errors.dni && (
        <p className="err" id={dniErrorId} role="alert">
          {errors.dni}
        </p>
      )}

      {isDuplicateEmail && errorMapping && (
        <div className="note" role="alert">
          <p>{errorMapping.formError}</p>
          {resendAvailable && (
            <>
              <p>
                Tu cuenta ya existe pero todavía no está verificada. Podés solicitar un nuevo
                enlace de activación.
              </p>
              {resendFeedback && (
                <p
                  className={resendFeedback.type === 'ok' ? 'ok' : 'err'}
                  role={resendFeedback.type === 'ok' ? 'status' : 'alert'}
                >
                  {resendFeedback.message}
                </p>
              )}
              <button
                type="button"
                className="btn out c sm"
                onClick={handleResend}
                disabled={isResending || cooldown > 0 || !onResendVerification}
              >
                {isResending
                  ? 'Reenviando...'
                  : cooldown > 0
                    ? `Reenviar en ${cooldown}s`
                    : 'Reenviar verificación'}
              </button>
            </>
          )}
        </div>
      )}

      {showFormError && (
        <p
          className={errorIsInfo ? 'note' : 'err'}
          role={errorIsInfo ? 'status' : 'alert'}
        >
          {displayedFormError}
        </p>
      )}

      <button
        className="go"
        type="submit"
        disabled={isBusy || requiresGoogleReauth}
      >
        {isBusy ? (
          <>
            <Spinner /> Creando cuenta...
          </>
        ) : (
          'Crear cuenta'
        )}
      </button>
    </form>
  );
}
