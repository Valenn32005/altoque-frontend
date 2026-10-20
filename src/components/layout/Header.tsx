import { useAuth } from '../../hooks/useAuth';

export interface HeaderProps {
  /** Navegación hacia la pantalla de inicio de sesión. */
  onNavigateLogin?: () => void;
  /** Navegación hacia la pantalla principal (Home). */
  onNavigateHome?: () => void;
}

export function Header({ onNavigateLogin, onNavigateHome }: HeaderProps) {
  const { user, isAuthenticated, isInitializing, logout } = useAuth();

  const handleHome = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (onNavigateHome) {
      event.preventDefault();
      onNavigateHome();
    }
  };

  return (
    <header className="bg-blue-700 text-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
        <div className="flex items-center gap-2">
          <a href="/" onClick={handleHome} className="text-2xl font-bold tracking-tight">
            AlToque
          </a>
          <span className="hidden text-sm text-blue-200 sm:inline">Marketplace de Servicios</span>
        </div>

        <nav className="flex items-center gap-4 text-sm">
          <a href="/" onClick={handleHome} className="transition-colors hover:text-blue-200">
            Inicio
          </a>

          {!isInitializing && !isAuthenticated && (
            <button
              type="button"
              onClick={onNavigateLogin}
              className="rounded-md bg-white px-3 py-1.5 font-medium text-blue-700 transition-colors hover:bg-blue-50"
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
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 font-semibold text-white">
                    {user.fullName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden font-medium sm:inline">{user.fullName}</span>
              </div>
              <button
                type="button"
                onClick={logout}
                className="rounded-md border border-blue-300 px-3 py-1.5 font-medium text-white transition-colors hover:bg-blue-600"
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
