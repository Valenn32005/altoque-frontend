import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { getAuthErrorCode, getAuthErrorMessage } from '../../services/authService';

export interface VerificationNoticeProps {
  email: string;
  onResend: (email: string) => Promise<void>;
  onBackToLogin: () => void;
}

const RESEND_COOLDOWN_SECONDS = 30;

export function VerificationNotice({ email, onResend, onBackToLogin }: VerificationNoticeProps) {
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (isResending || cooldown > 0) {
      return;
    }

    setIsResending(true);
    setFeedback(null);

    try {
      await onResend(email);
      setFeedback({
        type: 'ok',
        message: 'Te enviamos un nuevo correo de verificación. Revisá tu bandeja de entrada.',
      });
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      if (getAuthErrorCode(error) === 'TOO_MANY_RESENDS') {
        setFeedback({
          type: 'error',
          message:
            'Alcanzaste el límite de reenvíos. Esperá unos minutos antes de solicitar otro correo.',
        });
      } else if (getAuthErrorCode(error) === 'ACCOUNT_ALREADY_VERIFIED') {
        setFeedback({
          type: 'ok',
          message: 'Tu cuenta ya está verificada. Podés iniciar sesión.',
        });
      } else {
        setFeedback({
          type: 'error',
          message: getAuthErrorMessage(error),
        });
      }
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="card">
      <div className="check-badge" aria-hidden="true">
        <CheckCircle2 size={30} strokeWidth={2.2} />
      </div>

      <h2>Revisá tu correo</h2>
      <p className="sub">
        Te enviamos un enlace de verificación a <b>{email}</b>. Tu cuenta no se activa hasta que
        confirmes tu dirección.
      </p>

      <div className="mail">
        <small>Correo de verificación de AlToque</small>
        <b>Verificá tu cuenta de AlToque</b>
        <p>
          Abrí el enlace que te enviamos desde tu bandeja de entrada para activar tu cuenta de
          cliente.
        </p>
      </div>

      {feedback && (
        <p
          className={feedback.type === 'ok' ? 'ok' : 'err'}
          role={feedback.type === 'ok' ? 'status' : 'alert'}
        >
          {feedback.message}
        </p>
      )}

      <div className="stack">
        <button
          type="button"
          className="btn out c sm"
          onClick={handleResend}
          disabled={isResending || cooldown > 0}
        >
          {isResending
            ? 'Reenviando...'
            : cooldown > 0
              ? `Reenviar en ${cooldown}s`
              : 'Reenviar verificación'}
        </button>
        <button type="button" className="lnk" onClick={onBackToLogin}>
          Volver a iniciar sesión
        </button>
      </div>
    </div>
  );
}
