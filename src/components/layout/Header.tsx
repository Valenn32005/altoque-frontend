import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export function Header() {
  const { user, isAuthenticated, isInitializing, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="bg-brand-blue text-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center gap-2 hover:opacity-95 transition-opacity">
          <span className="font-heading text-2xl font-bold tracking-tight">AlToque</span>
          <span className="hidden text-sm text-blue-100 sm:inline">Marketplace de Servicios</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link to="/" className="transition-colors hover:text-blue-100">
            Inicio
          </Link>
          <Link
            to="/registro"
            className="rounded-full bg-brand-green px-4 py-2 font-bold text-white transition-colors hover:bg-brand-green-dark"
          >
            Crear cuenta
          </Link>

          {!isInitializing && !isAuthenticated && (
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="rounded-full border border-white/70 px-4 py-2 font-bold text-white transition-colors hover:bg-white/10"
            >
              Iniciar Sesión
            </button>
          )}

          {!isInitializing && isAuthenticated && user && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                {user.profilePhotoUrl ? (
                  <img
                    src={user.profilePhotoUrl}
                    alt={user.fullName}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-cyan font-semibold text-white">
                    {user.fullName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden font-medium sm:inline">{user.fullName}</span>
              </div>
              {(user.role === 'PROFESSIONAL' || user.role === 'CLIENT') && (
                <Link
                  to={
                    user.role === 'PROFESSIONAL'
                      ? `/profesionales/${user.professionalId ?? 'me'}`
                      : '/clientes/me'
                  }
                  className="rounded-full border border-white/70 px-3 py-1.5 font-medium text-white transition-colors hover:bg-white/10"
                >
                  Ver mi perfil
                </Link>
              )}
              <button
                type="button"
                onClick={logout}
                className="rounded-full border border-white/70 px-3 py-1.5 font-medium text-white transition-colors hover:bg-white/10"
              >
                Cerrar Sesión
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
