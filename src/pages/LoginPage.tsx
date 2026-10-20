import { useEffect, useState } from 'react';
import { LoginForm } from '../components/auth/LoginForm';
import { GoogleLoginButton } from '../components/auth/GoogleLoginButton';
import { Alert } from '../components/ui/Alert';
import { useAuth } from '../hooks/useAuth';
import { useNavigation } from '../hooks/useNavigation';

export interface LoginPageProps {
  /** Navegación de retorno al Home tras un login exitoso. */
  onNavigateHome?: () => void;
}

export function LoginPage({ onNavigateHome }: LoginPageProps) {
  const { isAuthenticated, isInitializing } = useAuth();
  const { replace } = useNavigation();
  const [googleError, setGoogleError] = useState<string | null>(null);
  const navigateHome = onNavigateHome ?? (() => replace('/'));

  // FR-014: un usuario con sesión activa no debe permanecer en /login.
  useEffect(() => {
    if (!isInitializing && isAuthenticated) {
      navigateHome();
    }
  }, [isAuthenticated, isInitializing, navigateHome]);

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Iniciá sesión en AlToque</h1>
        <p className="mt-1 text-sm text-gray-500">
          Accedé a tu cuenta para gestionar tus servicios.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <LoginForm onSuccess={navigateHome} />

        <div className="my-5 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-gray-200" />
          <span className="text-xs uppercase tracking-wide text-gray-400">O continúa con</span>
          <span className="h-px flex-1 bg-gray-200" />
        </div>

        {googleError && (
          <div className="mb-3">
            <Alert variant="warning">{googleError}</Alert>
          </div>
        )}

        <GoogleLoginButton
          onSuccess={navigateHome}
          onError={(error) => setGoogleError(error.message)}
        />
      </div>
    </div>
  );
}
