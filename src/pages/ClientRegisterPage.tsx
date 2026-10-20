import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ApiErrorResponse, RegisterClientRequest } from '../types/auth';
import { authService, toApiErrorResponse } from '../services/authService';
import { setAuthToken } from '../services/apiClient';
import { ClientRegisterForm } from '../components/auth/ClientRegisterForm';
import { VerificationNotice } from '../components/auth/VerificationNotice';

export function ClientRegisterPage() {
  const navigate = useNavigate();
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [serverError, setServerError] = useState<ApiErrorResponse | null>(null);

  const handleSubmit = async (values: RegisterClientRequest) => {
    setServerError(null);
    try {
      await authService.registerClient(values);
      setRegisteredEmail(values.email);
    } catch (error) {
      setServerError(toApiErrorResponse(error));
    }
  };

  const handleResendVerification = async (email: string) => {
    await authService.resendVerification({ email });
  };

  const handleGoogleSuccess = async (idToken: string) => {
    const response = await authService.registerWithGoogle({ id_token: idToken });
    setAuthToken(response.access_token);
    try {
      window.localStorage.setItem(
        'authUser',
        JSON.stringify({
          user_id: response.user_id,
          full_name: response.full_name,
          email: response.email,
          profile_photo_url: response.profile_photo_url,
        }),
      );
    } catch {
      // El almacenamiento local puede no estar disponible; la sesión ya está guardada.
    }
    navigate('/');
  };

  return (
    <div className="reg-page">
      <div className="reg-lay">
        <div className="reg-info">
          <span className="lb">Cliente</span>
          <h2>Necesito resolver un problema en casa</h2>
          <ul>
            <li>Publicá lo que necesitás arreglar, con fotos</li>
            <li>Compará cotizaciones de profesionales de tu zona</li>
            <li>Pagá por la plataforma, con el dinero resguardado</li>
          </ul>
        </div>

        <div className="card-wrap">
          <span className="peek" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6" />
            </svg>
          </span>

          {registeredEmail ? (
            <VerificationNotice
              email={registeredEmail}
              onResend={handleResendVerification}
              onBackToLogin={() => navigate('/')}
            />
          ) : (
            <ClientRegisterForm
              onSubmit={handleSubmit}
              onGoogleSuccess={handleGoogleSuccess}
              onResendVerification={handleResendVerification}
              serverError={serverError}
            />
          )}
        </div>
      </div>
    </div>
  );
}
