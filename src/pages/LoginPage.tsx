import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LoginForm } from '../components/auth/LoginForm';
import { GoogleLoginButton } from '../components/auth/GoogleLoginButton';
import { RoleSelectorModal } from '../components/auth/RoleSelectorModal';
import { Alert } from '../components/ui/Alert';
import { useAuth } from '../hooks/useAuth';
import { authService, formatSanctionDate } from '../services/authService';
import { SANCTION_NOTICE_STORAGE_KEY } from '../services/apiClient';
import { DASHBOARD_PATH, IDENTITY_VERIFICATION_PATH } from '../constants/routes';
import { isAuthServiceError } from '../types/auth';
import type { StatusFeedback } from '../types/auth';

export function LoginPage() {
  const { user, isAuthenticated, isInitializing, pendingRoleSelection } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [googleError, setGoogleError] = useState<string | null>(null);
  // El correo de Google no tiene cuenta: el login no la crea, se invita a registrarse.
  const [googleAccountMissing, setGoogleAccountMissing] = useState(false);

  // Lectura del aviso flash de cuenta sancionada (consumo de un solo uso).
  const [sanctionNotice] = useState<StatusFeedback | undefined>(() => {
    try {
      if (typeof window === 'undefined' || !window.sessionStorage) {
        return undefined;
      }
      const raw = window.sessionStorage.getItem(SANCTION_NOTICE_STORAGE_KEY);
      if (!raw) {
        return undefined;
      }
      window.sessionStorage.removeItem(SANCTION_NOTICE_STORAGE_KEY);
      const parsed = JSON.parse(raw) as { code?: unknown; message?: unknown; endsAt?: unknown };
      if (!parsed || typeof parsed !== 'object') {
        return undefined;
      }
      if (parsed.code === 'ACCOUNT_BANNED') {
        return {
          type: 'account_banned',
          message:
            typeof parsed.message === 'string' && parsed.message.length > 0
              ? parsed.message
              : 'Tu cuenta fue suspendida de forma permanente por un administrador.',
        };
      }
      if (parsed.code === 'ACCOUNT_RESTRICTED') {
        const rawEndsAt = typeof parsed.endsAt === 'string' ? parsed.endsAt : undefined;
        const formatted = rawEndsAt ? formatSanctionDate(rawEndsAt) : null;
        return {
          type: 'account_restricted',
          message: formatted
            ? `Tu cuenta está restringida hasta el ${formatted}.`
            : typeof parsed.message === 'string' && parsed.message.length > 0
              ? parsed.message
              : 'Tu cuenta está restringida temporalmente.',
          endsAt: rawEndsAt,
        };
      }
      return undefined;
    } catch {
      try {
        if (typeof window !== 'undefined' && window.sessionStorage) {
          window.sessionStorage.removeItem(SANCTION_NOTICE_STORAGE_KEY);
        }
      } catch {
        // Almacenamiento inaccesible
      }
      return undefined;
    }
  });

  const resolveTarget = () => {
    const stored = authService.getStoredSession();
    const role = stored?.role ?? user?.role;
    if (role === 'ADMIN') {
      return '/admin';
    }
    // US 34 (FR-004): tras iniciar sesión el Profesional vuelve a la verificación.
    const from = (location.state as { from?: unknown } | null)?.from;
    if (role === 'PROFESSIONAL' && from === IDENTITY_VERIFICATION_PATH) {
      return IDENTITY_VERIFICATION_PATH;
    }
    return DASHBOARD_PATH;
  };

  // FR-014: un usuario con sesión activa no debe permanecer en /login.
  useEffect(() => {
    if (!isInitializing && isAuthenticated) {
      navigate(resolveTarget(), { replace: true });
    }
  }, [isAuthenticated, isInitializing, navigate, user?.role]);

  // Bloqueo de scroll en body mientras el modal está abierto
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Listener para cerrar con tecla Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        navigate('/');
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [navigate]);

  const handleSuccess = () => {
    navigate(resolveTarget());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={() => navigate('/')}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-title"
        className="relative z-60 w-[400px] max-w-[calc(100%-32px)] max-h-[calc(100vh-32px)] overflow-y-auto rounded-[20px] bg-white p-8 shadow-[0_24px_60px_rgba(0,0,0,0.3)]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Cerrar"
          onClick={() => navigate('/')}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-2xl text-brand-muted transition hover:bg-brand-ice hover:text-brand-ink"
        >
          ×
        </button>

        <h2 id="login-title" className="font-heading text-2xl font-bold text-brand-ink mb-6 pr-8">
          Iniciar sesión
        </h2>

        <LoginForm onSuccess={handleSuccess} initialFeedback={sanctionNotice} />

        <div className="my-5 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-brand-line" />
          <span className="text-xs uppercase tracking-wide text-brand-muted">O continúa con</span>
          <span className="h-px flex-1 bg-brand-line" />
        </div>

        {googleError && (
          <div className="mb-3">
            <Alert variant="warning">
              {googleError}
              {googleAccountMissing && (
                <>
                  {' '}
                  <Link to="/registro" className="font-semibold underline">
                    Ir a registrarme
                  </Link>
                </>
              )}
            </Alert>
          </div>
        )}

        <GoogleLoginButton
          onSuccess={handleSuccess}
          onError={(error) => {
            setGoogleAccountMissing(isAuthServiceError(error) && error.status === 404);
            setGoogleError(error.message);
          }}
        />
      </div>

      {pendingRoleSelection !== null && <RoleSelectorModal />}
    </div>
  );
}
