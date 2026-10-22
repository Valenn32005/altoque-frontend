import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type {
  ApiErrorResponse,
  RegisterClientRequest,
  RegisterGoogleRequest,
} from '../../types/auth';
import { authService, toApiErrorResponse } from '../../services/authService';
import { savePendingRegistrationUser } from '../../services/pendingRegistration';
import { useAuth } from '../../hooks/useAuth';
import { DASHBOARD_PATH } from '../../constants/routes';
import { ClientRegisterForm } from './ClientRegisterForm';
import { VerificationNotice } from './VerificationNotice';

/**
 * Flujo de alta de cliente. No renderiza el layout de registro: la vista
 * unificada (`RegisterPage`) aporta el fondo, el panel de rol y la tarjeta.
 */
export function ClientRegistrationFlow() {
  const navigate = useNavigate();
  const { establishSession } = useAuth();
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [isActiveAccount, setIsActiveAccount] = useState(false);
  const [serverError, setServerError] = useState<ApiErrorResponse | null>(null);

  const handleSubmit = async (values: RegisterClientRequest) => {
    setServerError(null);
    try {
      const response = await authService.registerClient(values);
      // La verificación por email devuelve solo un token: guardamos los datos
      // del usuario para poder establecer la sesión al activar la cuenta.
      savePendingRegistrationUser({
        id: response.user_id,
        fullName: values.full_name,
        email: values.email,
        role: 'CLIENT',
      });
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
      // La cuenta de Google ya está activa: la sesión se establece al instante
      // y queda reflejada en el `AuthContext` (Header).
      establishSession({
        id: response.user_id,
        fullName: response.full_name,
        email: response.email,
        profilePhotoUrl: response.profile_photo_url ?? null,
        role: 'CLIENT',
        token: response.access_token,
      });
      setRegisteredEmail(response.email);
      setIsActiveAccount(true);
      navigate(DASHBOARD_PATH, { replace: true });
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
          <button className="go" type="button" onClick={() => navigate(DASHBOARD_PATH)}>
            Continuar al Dashboard
          </button>
          <button
            type="button"
            className="btn out c sm"
            onClick={() => navigate(DASHBOARD_PATH)}
          >
            Ir al Dashboard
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
