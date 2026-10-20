import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  ApiErrorResponse,
  RegisterClientRequest,
} from '../../types/auth';
import { hasResendVerificationAvailable } from '../../types/auth';
import {
  getAuthErrorCode,
  getAuthErrorMessage,
} from '../../services/authService';
import { PasswordRequirementList } from './PasswordRequirementList';

export interface ClientRegisterFormProps {
  onSubmit: (values: RegisterClientRequest) => Promise<void>;
  onGoogleSuccess: (idToken: string) => Promise<void>;
  onResendVerification?: (email: string) => Promise<void>;
  isLoading?: boolean;
  serverError?: ApiErrorResponse | null;
}

type FieldName = 'full_name' | 'email' | 'password';
type FieldErrors = Partial<Record<FieldName, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SECONDS = 30;

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  prompt: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

let googleScriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Identity Services no está disponible.'));
  }

  if (window.google?.accounts?.id) {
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
  onGoogleSuccess,
  onResendVerification,
  isLoading = false,
  serverError = null,
}: ClientRegisterFormProps) {
  const idPrefix = useId();
  const [values, setValues] = useState<RegisterClientRequest>({
    full_name: '',
    email: '',
    password: '',
  });
  const [touched, setTouched] = useState<Record<FieldName, boolean>>({
    full_name: false,
    email: false,
    password: false,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<{
    type: 'ok' | 'error';
    message: string;
  } | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [isGoogleBusy, setIsGoogleBusy] = useState(false);
  const [isGoogleDisabled, setIsGoogleDisabled] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<{
    type: 'info' | 'error';
    message: string;
  } | null>(null);

  const isBusy = isLoading || isSubmitting;
  const resendAvailable = hasResendVerificationAvailable(serverError);

  useEffect(() => {
    if (!serverError?.fields?.length) {
      return;
    }

    const fieldErrors: FieldErrors = {};
    serverError.fields.forEach((field) => {
      if (field.field === 'full_name' || field.field === 'email' || field.field === 'password') {
        fieldErrors[field.field] = field.message;
      }
    });

    if (Object.keys(fieldErrors).length > 0) {
      setErrors((current) => ({ ...current, ...fieldErrors }));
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
    if (touched[field]) {
      const message =
        field === 'full_name'
          ? validateName(value)
          : field === 'email'
            ? validateEmail(value)
            : validatePassword(value);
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
          : validatePassword(values.password);
    setErrors((current) => ({ ...current, [field]: message }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: FieldErrors = {
      full_name: validateName(values.full_name),
      email: validateEmail(values.email),
      password: validatePassword(values.password),
    };

    setTouched({ full_name: true, email: true, password: true });
    setErrors(nextErrors);
    setResendFeedback(null);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        full_name: values.full_name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
    } catch {
      // El contenedor (página) es responsable de mapear el error a `serverError`.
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
      if (getAuthErrorCode(error) === 'TOO_MANY_RESENDS') {
        setResendFeedback({
          type: 'error',
          message:
            'Alcanzaste el límite de reenvíos. Esperá unos minutos antes de intentar de nuevo.',
        });
      } else {
        setResendFeedback({ type: 'error', message: getAuthErrorMessage(error) });
      }
    } finally {
      setIsResending(false);
    }
  };

  const handleGoogleClick = async () => {
    if (isGoogleDisabled || isGoogleBusy || isBusy) {
      return;
    }

    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
    if (!googleClientId) {
      setGoogleNotice({
        type: 'info',
        message: 'El registro con Google no está configurado en este entorno.',
      });
      setIsGoogleDisabled(true);
      return;
    }

    setIsGoogleBusy(true);
    setGoogleNotice(null);

    try {
      await loadGoogleScript();
      const googleId = window.google?.accounts?.id;
      if (!googleId) {
        throw new Error('Google Identity Services no está disponible.');
      }

      googleId.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          try {
            await onGoogleSuccess(response.credential);
          } catch (error) {
            if (getAuthErrorCode(error) === 'GOOGLE_NOT_CONFIGURED') {
              setIsGoogleDisabled(true);
              setGoogleNotice({
                type: 'info',
                message:
                  'El registro con Google no está disponible en este entorno. Podés crear tu cuenta con email y contraseña.',
              });
            } else {
              setGoogleNotice({ type: 'error', message: getAuthErrorMessage(error) });
            }
          }
        },
      });
      googleId.prompt();
    } catch (error) {
      setGoogleNotice({
        type: 'error',
        message: getAuthErrorMessage(error),
      });
    } finally {
      setIsGoogleBusy(false);
    }
  };

  const nameErrorId = `${idPrefix}-name-error`;
  const emailErrorId = `${idPrefix}-email-error`;
  const passwordErrorId = `${idPrefix}-password-error`;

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
        disabled={isGoogleDisabled || isGoogleBusy || isBusy}
      >
        {isGoogleBusy ? <Spinner /> : <GoogleIcon />}
        {isGoogleBusy ? 'Conectando con Google...' : 'Registrarme con Google'}
      </button>

      {googleNotice && (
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
        Nombre completo
        <input
          id={`${idPrefix}-full-name`}
          type="text"
          name="full_name"
          value={values.full_name}
          onChange={(event) => updateField('full_name', event.target.value)}
          onBlur={() => handleBlur('full_name')}
          placeholder="Ej: Martín Gómez"
          autoComplete="name"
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
        Email
        <input
          id={`${idPrefix}-email`}
          type="email"
          name="email"
          value={values.email}
          onChange={(event) => updateField('email', event.target.value)}
          onBlur={() => handleBlur('email')}
          placeholder="nombre@email.com"
          autoComplete="email"
          aria-label="Email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? emailErrorId : undefined}
        />
      </label>
      {errors.email && (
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

      {resendAvailable && serverError && (
        <div className="note" role="alert">
          <p>{serverError.message}</p>
          <p>
            Tu cuenta ya existe pero todavía no está verificada. Podés solicitar un nuevo enlace
            de activación.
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
        </div>
      )}

      {serverError && !resendAvailable && (
        <p className="err" role="alert">
          {serverError.message}
        </p>
      )}

      <button className="go" type="submit" disabled={isBusy}>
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
