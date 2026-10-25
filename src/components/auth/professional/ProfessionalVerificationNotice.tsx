import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { getAuthErrorCode } from '../../../services/authService';
import { mapProfessionalRegistrationError } from '../../../utils/authErrorMessages';
import type { ResendFeedback } from '../../../types/professionalRegistration';

export interface ProfessionalVerificationNoticeProps {
  variant: 'email-pending' | 'google-active' | 'existing-account';
  email?: string;
  onResend?: (email: string) => Promise<void>;
  onContinue?: () => void;
  onBackHome: () => void;
}

const RESEND_COOLDOWN_SECONDS = 30;

export function ProfessionalVerificationNotice({
  variant,
  email = '',
  onResend,
  onContinue,
  onBackHome,
}: ProfessionalVerificationNoticeProps) {
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [feedback, setFeedback] = useState<ResendFeedback>(null);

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
    if (!onResend || isResending || cooldown > 0) {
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
      const code = getAuthErrorCode(error);
      setFeedback({
        type: 'error',
        message:
          code === 'ACCOUNT_ALREADY_VERIFIED'
            ? 'La cuenta ya está activa. No es necesario reenviar la verificación.'
            : mapProfessionalRegistrationError(error).formError ??
              'No pudimos reenviar la verificación. Intentá nuevamente.',
      });
    } finally {
      setIsResending(false);
    }
  };

  if (variant === 'google-active') {
    return (
      <div className="card">
        <div className="check-badge" aria-hidden="true">
          <CheckCircle2 size={30} strokeWidth={2.2} />
        </div>
        <h2>Tu cuenta ya está activa</h2>
        <p className="sub">
          Tu cuenta profesional se creó con Google y ya está verificada. Podés continuar en
          AlToque.
        </p>
        <div className="stack">
          <button className="go" type="button" onClick={onContinue}>
            Continuar a la aplicación
          </button>
          <button type="button" className="btn out c sm" onClick={onBackHome}>
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  if (variant === 'existing-account') {
    return (
      <div className="card">
        <div className="check-badge" aria-hidden="true">
          <CheckCircle2 size={30} strokeWidth={2.2} />
        </div>
        <h2>Perfil profesional vinculado</h2>
        <p className="sub">
          La cuenta <b>{email}</b> ya estaba verificada, así que agregamos tu perfil
          profesional a esa misma cuenta. Iniciá sesión con tu contraseña de siempre para
          continuar.
        </p>
        <div className="stack">
          <button className="go" type="button" onClick={onContinue}>
            Iniciar sesión
          </button>
          <button type="button" className="btn out c sm" onClick={onBackHome}>
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="check-badge" aria-hidden="true">
        <CheckCircle2 size={30} strokeWidth={2.2} />
      </div>
      <h2>Revisá tu correo</h2>
      <p className="sub">
        Te enviamos un enlace de verificación a <b>{email}</b>. Tu cuenta de profesional queda
        pendiente hasta que confirmes tu correo.
      </p>

      <div className="mail">
        <small>Correo de verificación de AlToque</small>
        <b>Verificá tu cuenta de AlToque</b>
        <p>Abrí el enlace que te enviamos para activar tu cuenta.</p>
      </div>

      {feedback && (
        <p
          className={feedback.type === 'error' ? 'err' : 'ok'}
          role={feedback.type === 'error' ? 'alert' : 'status'}
        >
          {feedback.message}
        </p>
      )}

      <div className="stack">
        <button
          type="button"
          className="btn out c sm"
          onClick={handleResend}
          disabled={isResending || cooldown > 0 || !onResend}
        >
          {isResending
            ? 'Reenviando...'
            : cooldown > 0
              ? `Reenviar en ${cooldown}s`
              : 'Reenviar verificación'}
        </button>
        <button type="button" className="lnk" onClick={onBackHome}>
          Volver al inicio
        </button>
      </div>
    </div>
  );
}
