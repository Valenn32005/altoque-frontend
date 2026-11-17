import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { DASHBOARD_PATH } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import type { UserRole } from '../../types/auth';
import { Button } from '../ui/Button';

export interface ProtectedRouteProps {
  allowedRoles?: readonly UserRole[];
  /** Redirige al dashboard (donde corre el onboarding) mientras el perfil no esté completo. */
  requireCompletedProfile?: boolean;
  children?: ReactNode;
}

export function ProtectedRoute({ allowedRoles, requireCompletedProfile = false, children }: ProtectedRouteProps) {
  const { user, isAuthenticated, isInitializing, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div
        className="flex min-h-[50vh] items-center justify-center"
        role="status"
        aria-label="Cargando"
      >
        <svg
          className="h-8 w-8 animate-spin text-brand-blue"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    // US 34 (FR-004): se conserva la ruta pedida para volver tras iniciar sesión.
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (user.role === undefined) {
    const handleReLogin = () => {
      logout();
      navigate('/login');
    };

    return (
      <div className="mx-auto my-12 max-w-md rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
        <h2 className="mb-2 text-xl font-bold text-brand-ink">
          Para ver tu perfil necesitamos que vuelvas a iniciar sesión
        </h2>
        <p className="mb-6 text-sm text-brand-muted">
          Para acceder a esta sección se requiere actualizar los datos de tu sesión activa.
        </p>
        <Button onClick={handleReLogin} className="w-full">
          Iniciar sesión
        </Button>
      </div>
    );
  }

  if (user.role === 'ADMIN' && (!allowedRoles || !allowedRoles.includes('ADMIN'))) {
    return <Navigate to="/admin" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto my-12 max-w-md rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
        <h2 className="mb-2 text-xl font-bold text-brand-ink">
          No tenés permiso para ver esta página
        </h2>
        <p className="text-sm text-brand-muted">
          Esta sección no corresponde a tu tipo de cuenta.
        </p>
      </div>
    );
  }

  if (requireCompletedProfile && user.profileCompleted === false) {
    return <Navigate to={DASHBOARD_PATH} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
