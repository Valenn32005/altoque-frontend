import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import type { AuthErrorCode, VerifyEmailResponse } from '../types/auth';
import {
  AuthApiError,
  authService,
  getAuthErrorCode,
  getAuthErrorMessage,
} from '../services/authService';
import { setAuthToken } from '../services/apiClient';
import {
  clearPendingRegistrationUser,
  consumePendingRegistrationUser,
  peekPendingRegistrationRole,
} from '../services/pendingRegistration';
import { useAuth } from '../hooks/useAuth';
import { DASHBOARD_PATH } from '../constants/routes';
import { mapProfessionalRegistrationError } from '../utils/authErrorMessages';
import { ROLE_ICONS } from '../constants/roleIcons';

type VerificationStatus = 'verifying' | 'success' | 'error';

function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <div className={inverted ? 'logo inv' : 'logo'}>
      <span className="mark" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
        </svg>
      </span>
      AlToque
    </div>
  );
}

function Spinner() {
  return (
    <svg className="spin" width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function VerifyAccountPage() {
  const navigate = useNavigate();
  const { establishSession } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [role, setRole] = useState<'CLIENT' | 'PROFESSIONAL'>(
    () => peekPendingRegistrationRole() ?? 'CLIENT',
  );
  const [status, setStatus] = useState<VerificationStatus>(token ? 'verifying' : 'error');
  const [errorCode, setErrorCode] = useState<AuthErrorCode | undefined>(
    token ? undefined : 'INVALID_TOKEN',
  );
  const [errorMessage, setErrorMessage] = useState(
    token ? '' : 'El enlace de verificación no es válido.',
  );

  const [email, setEmail] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<{
    type: 'ok' | 'error';
    message: string;
  } | null>(null);

  const verificationRef = useRef<{
    token: string | null;
    promise: Promise<VerifyEmailResponse> | null;
  }>({ token: null, promise: null });

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorCode('INVALID_TOKEN');
      setErrorMessage('El enlace de verificación no es válido.');
      setRole(peekPendingRegistrationRole() ?? 'CLIENT');
      return;
    }

    let active = true;
    if (verificationRef.current.token !== token || !verificationRef.current.promise) {
      const promise = authService.verifyEmail({ token });
      verificationRef.current = { token, promise };
    }

    const promise = verificationRef.current.promise;
    if (!promise) {
      return;
    }

    promise
      .then((response) => {
        if (!active) {
          return;
        }
        // Resolución de rol en éxito: respuesta del backend -> datos guardados -> cliente por defecto.
        const pending = consumePendingRegistrationUser();
        const pendingRole =
          pending?.role === 'PROFESSIONAL' || pending?.role === 'CLIENT'
            ? pending.role
            : undefined;
        const finalRole = response.role ?? pendingRole ?? 'CLIENT';
        setRole(finalRole);

        // Si el registro guardó los datos del usuario, la sesión se establece
        // completa en el `AuthContext` (Header) y no solo el token en el
        // `apiClient`. Si no había rol en los datos guardados, se usa el de la respuesta.
        if (pending) {
          const roleForSession = pending.role ?? response.role;
          establishSession({
            id: pending.id,
            fullName: pending.fullName,
            email: pending.email,
            token: response.accessToken,
            ...(roleForSession ? { role: roleForSession } : {}),
          });
        } else {
          clearPendingRegistrationUser();
          setAuthToken(response.accessToken);
        }
        setStatus('success');
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        const mapping = mapProfessionalRegistrationError(error);
        const code = getAuthErrorCode(error) ?? (mapping.code as AuthErrorCode) ?? undefined;
        setErrorCode(code);
        setErrorMessage(
          mapping.formError ??
            getAuthErrorMessage(error) ??
            'No pudimos verificar tu cuenta. Intentá nuevamente.',
        );

        // Resolución de rol ante errores:
        // - Enlace vencido/usado (TOKEN_EXPIRED / 410): role del error -> peek -> CLIENT
        // - Enlace inválido u otros: peek -> CLIENT
        const errorRole =
          error instanceof AuthApiError
            ? error.role
            : typeof error === 'object' &&
                error !== null &&
                'role' in error &&
                (error.role === 'CLIENT' || error.role === 'PROFESSIONAL')
              ? (error as { role?: 'CLIENT' | 'PROFESSIONAL' }).role
              : undefined;

        if (code === 'TOKEN_EXPIRED') {
          setRole(errorRole ?? peekPendingRegistrationRole() ?? 'CLIENT');
        } else {
          setRole(peekPendingRegistrationRole() ?? 'CLIENT');
        }

        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [token, establishSession]);

  const handleResend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email.trim() || isResending) {
      return;
    }

    setIsResending(true);
    setResendFeedback(null);

    try {
      await authService.resendVerification({ email: email.trim() });
      setResendFeedback({
        type: 'ok',
        message: 'Te enviamos un nuevo correo de verificación. Revisá tu bandeja de entrada.',
      });
    } catch (error) {
      const code = getAuthErrorCode(error);
      const mapping = mapProfessionalRegistrationError(error);

      if (code === 'TOO_MANY_RESENDS') {
        setResendFeedback({
          type: 'error',
          message:
            'Alcanzaste el límite de reenvíos. Esperá unos minutos antes de solicitar otro correo.',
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
            mapping.formError ??
            'No pudimos reenviar la verificación. Intentá nuevamente.',
        });
      }
    } finally {
      setIsResending(false);
    }
  };

  const errorHeading =
    errorCode === 'TOKEN_EXPIRED' ? 'Este enlace ya no es válido' : 'No pudimos verificar tu cuenta';
  const errorDetail =
    errorCode === 'TOKEN_EXPIRED'
      ? 'El enlace venció o ya fue utilizado. Podés solicitar un nuevo correo de verificación.'
      : errorCode === 'INVALID_TOKEN'
        ? 'El enlace de verificación no es válido.'
        : errorMessage;

  const roleIcon = role === 'PROFESSIONAL' ? ROLE_ICONS.PROFESSIONAL : ROLE_ICONS.CLIENT;

  return (
    <section
      className={role === 'PROFESSIONAL' ? 'reg-view reg-pro' : 'reg-view'}
      aria-label="Verificación de cuenta"
    >
      <div className="brand-bar">
        <Logo inverted />
      </div>

      <div className="reg-wrap">
        <div className="reg-lay">
          <div className="card-wrap">
            <span className="peek" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d={roleIcon} />
              </svg>
            </span>

            <div className="card">
              {status === 'verifying' && (
                <>
                  <div className="check-badge" aria-hidden="true">
                    <Spinner />
                  </div>
                  <h2>Verificando tu cuenta</h2>
                  <p className="sub">Estamos procesando tu enlace de activación. Esperá un momento.</p>
                </>
              )}

              {status === 'success' && (
                <>
                  <div className="check-badge" aria-hidden="true">
                    <CheckCircle2 size={30} strokeWidth={2.2} />
                  </div>
                  <h2>¡Cuenta verificada!</h2>
                  <p className="sub">
                    Tu cuenta ya está activa y tu sesión se inició automáticamente. Ya podés
                    continuar en AlToque.
                  </p>
                  <button className="go" type="button" onClick={() => navigate(DASHBOARD_PATH)}>
                    Continuar a la aplicación
                  </button>
                </>
              )}

              {status === 'error' && (
                <>
                  <h2>{errorHeading}</h2>
                  <p className="sub">{errorDetail}</p>

                  <form onSubmit={handleResend}>
                    <label className="fl" htmlFor="verification-email">
                      Email de tu cuenta
                      <input
                        id="verification-email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="nombre@email.com"
                        autoComplete="email"
                        aria-label="Email de tu cuenta"
                      />
                    </label>

                    {resendFeedback && (
                      <p
                        className={resendFeedback.type === 'ok' ? 'ok' : 'err'}
                        role={resendFeedback.type === 'ok' ? 'status' : 'alert'}
                      >
                        {resendFeedback.message}
                      </p>
                    )}

                    <button className="go" type="submit" disabled={isResending || !email.trim()}>
                      {isResending ? 'Reenviando...' : 'Reenviar verificación'}
                    </button>
                  </form>

                  <p className="sub">También podés volver al inicio.</p>
                  <button
                    type="button"
                    className="btn out c sm"
                    onClick={() => navigate('/')}
                  >
                    Volver al inicio
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
