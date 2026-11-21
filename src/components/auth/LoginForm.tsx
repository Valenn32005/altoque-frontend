import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/authService';
import {
  isAuthServiceError,
  type LoginFormErrors,
  type LoginRequest,
  type StatusFeedback,
} from '../../types/auth';
import { normalizeEmail, validateLoginForm } from '../../utils/validation';
import { AUTH_MESSAGES } from '../../services/authService';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

export interface LoginFormProps {
  /** Callback ejecutado tras un inicio de sesión exitoso. */
  onSuccess?: () => void;
  /** Permite inyectar una dirección de correo prellenada (opcional). */
  initialEmail?: string;
  /** Feedback inicial opcional (ej. aviso de sanción flash). */
  initialFeedback?: StatusFeedback;
}

const IDLE_FEEDBACK: StatusFeedback = { type: 'idle', message: '' };

export function LoginForm({ onSuccess, initialEmail = '', initialFeedback }: LoginFormProps) {
  const { login } = useAuth();

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [feedback, setFeedback] = useState<StatusFeedback>(initialFeedback ?? IDLE_FEEDBACK);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResendingVerification, setIsResendingVerification] = useState(false);

  /** Validación reactiva de un campo puntual (onChange / onBlur) — < 100ms. */
  function revalidateField(field: 'email' | 'password', value: string) {
    const fieldErrors = validateLoginForm(
      field === 'email' ? value : email,
      field === 'password' ? value : password,
    );

    setErrors((prev) => {
      const next = { ...prev, general: undefined };
      const message = fieldErrors[field];
      if (message) {
        next[field] = message;
      } else {
        delete next[field];
      }
      return next;
    });
  }

  function resetFeedbackIfNeeded() {
    if (feedback.type !== 'idle') {
      setFeedback(IDLE_FEEDBACK);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    // Validación cliente completa antes de cualquier petición HTTP (FR-002/003).
    const validationErrors = validateLoginForm(email, password);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFeedback(IDLE_FEEDBACK);
      return;
    }

    setErrors({});
    setFeedback({ type: 'submitting', message: '' });
    setIsSubmitting(true);

    const credentials: LoginRequest = {
      email: normalizeEmail(email),
      password,
    };

    try {
      await login(credentials);
      onSuccess?.();
    } catch (error) {
      if (isAuthServiceError(error)) {
        setErrors((prev) => ({
          ...prev,
          ...Object.fromEntries(error.fieldErrors.map((item) => [item.field, item.message])),
        }));
        setFeedback({ type: error.feedbackType, message: error.message });
      } else {
        setFeedback({ type: 'network_error', message: AUTH_MESSAGES.unexpected });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendVerification() {
    setIsResendingVerification(true);
    try {
      const response = await authService.resendVerificationEmail(email);
      setFeedback({ type: 'resend_success', message: response.message });
    } catch (error) {
      setFeedback({
        type: 'network_error',
        message: isAuthServiceError(error) ? error.message : AUTH_MESSAGES.networkError,
      });
    } finally {
      setIsResendingVerification(false);
    }
  }

  const showFeedback = feedback.type !== 'idle' && feedback.type !== 'submitting';

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {showFeedback && (
        <Alert
          variant={
            feedback.type === 'resend_success'
              ? 'success'
              : feedback.type === 'unverified_account'
                ? 'warning'
                : 'error'
          }
          title={
            feedback.type === 'resend_success'
              ? 'Listo'
              : feedback.type === 'unverified_account'
                ? 'Tu cuenta no está verificada'
                : feedback.type === 'account_banned'
                  ? 'Cuenta suspendida'
                  : feedback.type === 'account_restricted'
                    ? 'Cuenta restringida'
                    : 'No pudimos iniciar tu sesión'
          }
          action={
            feedback.type === 'unverified_account' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isResendingVerification}
                disabled={isResendingVerification}
                onClick={() => void handleResendVerification()}
              >
                Reenviar correo de activación
              </Button>
            ) : undefined
          }
        >
          <p>{feedback.message}</p>
        </Alert>
      )}

      <Input
        id="login-email"
        label="Correo electrónico"
        type="email"
        autoComplete="email"
        placeholder="usuario@ejemplo.com"
        required
        value={email}
        error={errors.email}
        disabled={isSubmitting}
        onChange={(event) => {
          setEmail(event.target.value);
          resetFeedbackIfNeeded();
          revalidateField('email', event.target.value);
        }}
        onBlur={(event) => revalidateField('email', event.target.value)}
      />

      <Input
        id="login-password"
        label="Contraseña"
        type={showPassword ? 'text' : 'password'}
        autoComplete="current-password"
        placeholder="••••••••"
        required
        value={password}
        error={errors.password}
        disabled={isSubmitting}
        onChange={(event) => {
          setPassword(event.target.value);
          resetFeedbackIfNeeded();
          revalidateField('password', event.target.value);
        }}
        onBlur={(event) => revalidateField('password', event.target.value)}
      />

      <label className="showpw">
        <input
          type="checkbox"
          id="login-show-password"
          checked={showPassword}
          onChange={(event) => setShowPassword(event.target.checked)}
        />
        Mostrar contraseña
      </label>

      {errors.general && (
        <p role="alert" className="text-xs font-medium text-brand-red">
          {errors.general}
        </p>
      )}

      <Button
        type="submit"
        variant="brand"
        size="lg"
        className="w-full"
        isLoading={isSubmitting}
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Ingresando...' : 'Ingresar'}
      </Button>

      {isResendingVerification && (
        <p className="text-center text-xs text-brand-muted">Reenviando correo de activación...</p>
      )}

      <p className="text-center text-sm text-brand-muted">
        ¿No tenés una cuenta?{' '}
        <Link to="/registro" className="font-bold text-brand-blue underline hover:opacity-80">
          Registrate
        </Link>
      </p>

      <p className="text-center text-sm text-brand-muted">
        <Link to="/olvide-contrasena" className="font-semibold text-brand-blue underline hover:opacity-80">
          ¿Te olvidaste tu contraseña?
        </Link>
      </p>
    </form>
  );
}
