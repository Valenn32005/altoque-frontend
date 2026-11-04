import type { ReactNode } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import type { UserRole } from '../../types/auth';

export interface ProtectedRouteProps {
  allowedRoles?: readonly UserRole[];
  children?: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, isAuthenticated, isInitializing, logout } = useAuth();
  const navigate = useNavigate();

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
    return <Navigate to="/login" replace />;
  }

  if (user.role === undefined) {
    const handleReLogin = () => {
      logout();
      navigate('/login');
    };

    return (
      <div className="mx-auto my-12 max-w-md rounded-xl border border-brand-line bg-white p-8 text-center shadow-sm">
        <h2 className="mb-2 text-xl font-bold text-brand-ink">
          Para ver tu perfil necesitamos que vuelvas a iniciar sesión
        </h2>
        <p className="mb-6 text-sm text-brand-muted">
          Para acceder a esta sección se requiere actualizar los datos de tu sesión activa.
        </p>
        <button
          type="button"
          onClick={handleReLogin}
          className="w-full rounded-lg bg-brand-blue px-4 py-2.5 font-bold text-white transition-colors hover:bg-brand-blue-dark"
        >
          Iniciar sesión
        </button>
      </div>
    );
  }

  if (user.role === 'ADMIN' && (!allowedRoles || !allowedRoles.includes('ADMIN'))) {
    return <Navigate to="/admin" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto my-12 max-w-md rounded-xl border border-brand-line bg-white p-8 text-center shadow-sm">
        <h2 className="mb-2 text-xl font-bold text-brand-ink">
          No tenés permiso para ver esta página
        </h2>
        <p className="text-sm text-brand-muted">
          Esta sección no corresponde a tu tipo de cuenta.
        </p>
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
}
