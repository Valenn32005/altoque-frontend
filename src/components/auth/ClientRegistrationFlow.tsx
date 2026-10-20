import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type {
  ApiErrorResponse,
  RegisterClientRequest,
  RegisterGoogleRequest,
} from '../../types/auth';
import { authService, toApiErrorResponse } from '../../services/authService';
import { setAuthToken } from '../../services/apiClient';
import { ClientRegisterForm } from './ClientRegisterForm';
import { VerificationNotice } from './VerificationNotice';

/**
 * Flujo de alta de cliente. No renderiza el layout de registro: la vista
 * unificada (`RegisterPage`) aporta el fondo, el panel de rol y la tarjeta.
 */
export function ClientRegistrationFlow() {
  const navigate = useNavigate();
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [isActiveAccount, setIsActiveAccount] = useState(false);
  const [serverError, setServerError] = useState<ApiErrorResponse | null>(null);

  const handleSubmit = async (values: RegisterClientRequest) => {
    setServerError(null);
    try {
      await authService.registerClient(values);
      setRegisteredEmail(values.email);
      setIsActiveAccount(false);
    } catch (error) {
      setServerError(toApiErrorResponse(error));
    }
  };

  const handleGoogleSubmit = async (values: RegisterGoogleRequest) => {
    setServerError(null);
    try {
      const response = await authService.registerWithGoogle(values);
      setAuthToken(response.access_token);
      setRegisteredEmail(response.email);
      setIsActiveAccount(true);
    } catch (error) {
      setServerError(toApiErrorResponse(error));
    }
  };

  const handleResendVerification = async (email: string) => {
    await authService.resendVerification({ email });
  };

  if (registeredEmail && isActiveAccount) {
    return (
      <div className="card">
        <h2>Tu cuenta ya está activa.</h2>
        <p className="sub">
          Tu cuenta de cliente se creó con Google y ya está verificada. Podés continuar en
          AlToque.
        </p>
        <div className="stack">
          <button className="go" type="button" onClick={() => navigate('/')}>
            Continuar a la aplicación
          </button>
          <button type="button" className="btn out c sm" onClick={() => navigate('/')}>
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  if (registeredEmail) {
    return (
      <VerificationNotice
        email={registeredEmail}
        onResend={handleResendVerification}
        onBackToLogin={() => navigate('/')}
      />
    );
  }

  return (
    <ClientRegisterForm
      onSubmit={handleSubmit}
      onGoogleSubmit={handleGoogleSubmit}
      onResendVerification={handleResendVerification}
      onClearServerError={() => setServerError(null)}
      serverError={serverError}
    />
  );
}
