import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { toMediaSrc } from '../../utils/mediaUrl';

export function Header() {
  const { user, isAuthenticated, isInitializing, logout, switchRole } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const toggleMenu = () => {
    setIsMenuOpen((prev) => !prev);
  };

  const closeMenu = (returnFocus = false) => {
    setIsMenuOpen(false);
    if (returnFocus) {
      buttonRef.current?.focus();
    }
  };

  const handleLogout = () => {
    closeMenu();
    logout();
  };

  const handleSwitchRole = async () => {
    if (!user || isSwitchingRole) {
      return;
    }
    const targetRole = user.role === 'CLIENT' ? 'PROFESSIONAL' : 'CLIENT';
    setIsSwitchingRole(true);
    try {
      await switchRole(targetRole);
      closeMenu();
    } finally {
      setIsSwitchingRole(false);
    }
  };

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        closeMenu(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  return (
    <header className="bg-brand-blue text-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center gap-2 transition-opacity hover:opacity-95">
          <span className="font-heading text-2xl font-bold tracking-tight">AlToque</span>
          <span className="hidden text-sm text-blue-100 sm:inline">Marketplace de Servicios</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link to="/" className="transition-colors hover:text-blue-100">
            Inicio
          </Link>
          {!isInitializing && !isAuthenticated && (
            <>
              <Link
                to="/registro"
                className="rounded-full bg-brand-green px-4 py-2 font-bold text-white transition-colors hover:bg-brand-green-dark"
              >
                Crear cuenta
              </Link>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="rounded-full border border-white/70 px-4 py-2 font-bold text-white transition-colors hover:bg-white/10"
              >
                Iniciar Sesión
              </button>
            </>
          )}

          {!isInitializing && isAuthenticated && user && (
            <div className="relative">
              <button
                ref={buttonRef}
                type="button"
                onClick={toggleMenu}
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                aria-label={`Menú de ${user.fullName}`}
                className="flex items-center gap-2 rounded-full p-1 text-white transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50"
              >
                {user.profilePhotoUrl ? (
                  <img
                    src={toMediaSrc(user.profilePhotoUrl)}
                    alt={user.fullName}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-cyan font-semibold text-white">
                    {user.fullName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden pr-2 font-medium sm:inline">{user.fullName}</span>
              </button>

              {isMenuOpen && (
                <div
                  ref={menuRef}
                  role="menu"
                  aria-label="Menú de usuario"
                  className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-brand-line bg-white p-1.5 text-brand-ink shadow-lg"
                >
                  <Link
                    to="/mi-perfil"
                    role="menuitem"
                    onClick={() => closeMenu()}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-ink transition hover:bg-brand-soft"
                  >
                    Mi perfil
                  </Link>
                  <Link
                    to="/mi-perfil/editar"
                    role="menuitem"
                    onClick={() => closeMenu()}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-ink transition hover:bg-brand-soft"
                  >
                    Editar perfil
                  </Link>
                  {user.roles && user.roles.length === 2 && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSwitchRole}
                      disabled={isSwitchingRole}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-ink transition hover:bg-brand-soft disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {isSwitchingRole
                        ? 'Cambiando rol...'
                        : user.role === 'CLIENT'
                          ? 'Cambiar a Profesional'
                          : 'Cambiar a Cliente'}
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-red transition hover:bg-brand-red-tint"
                  >
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
