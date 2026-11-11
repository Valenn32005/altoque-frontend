import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FAVORITES_PATH,
  PROFESSIONAL_QUOTATIONS_PATH,
} from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { toMediaSrc } from '../../utils/mediaUrl';
import { PageContainer } from '../ui/PageContainer';

export type HeaderVariant = 'public' | 'client';

export interface HeaderProps {
  /**
   * Identidad visual de la cabecera. `client` aplica el verde de la
   * experiencia de cliente; por defecto se mantiene el azul público.
   */
  variant?: HeaderVariant;
}

export function Header({ variant = 'public' }: HeaderProps) {
  const { user, isAuthenticated, isInitializing, logout, switchRole } = useAuth();
  const isClientTheme = variant === 'client';
  const headerTheme = isClientTheme ? 'bg-brand-green' : 'bg-brand-blue';
  const softTextTheme = isClientTheme ? 'text-emerald-100' : 'text-blue-100';
  const linkHoverTheme = isClientTheme ? 'hover:text-emerald-100' : 'hover:text-blue-100';
  const avatarTheme = isClientTheme ? 'bg-brand-green-dark' : 'bg-brand-cyan';
  const primaryCtaTheme = isClientTheme
    ? 'bg-brand-blue hover:bg-brand-blue-dark'
    : 'bg-brand-green hover:bg-brand-green-dark';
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
    if (!user || user.role === 'ADMIN' || isSwitchingRole) {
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

  const avatarUrl =
    user?.role === 'PROFESSIONAL'
      ? user.professionalProfileImageUrl
      : user?.profilePhotoUrl;

  return (
    <header className={`${headerTheme} text-white shadow-md`}>
      <PageContainer padded className="flex items-center justify-between py-4">
        <Link to="/" className="flex items-center gap-2 transition-opacity hover:opacity-95">
          <span className="font-heading text-2xl font-bold tracking-tight">AlToque</span>
          <span className={`hidden text-sm sm:inline ${softTextTheme}`}>
            Marketplace de Servicios
          </span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link to="/" className={`transition-colors ${linkHoverTheme}`}>
            Inicio
          </Link>
          {!isInitializing && !isAuthenticated && (
            <>
              <Link
                to="/registro"
                className={`rounded-full px-4 py-2 font-bold text-white transition-colors ${primaryCtaTheme}`}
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
                {avatarUrl ? (
                  <img
                    src={toMediaSrc(avatarUrl)}
                    alt={user.fullName}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full font-semibold text-white ${avatarTheme}`}
                  >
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
                  {user.role === 'ADMIN' ? (
                    <>
                      <Link
                        to="/admin"
                        role="menuitem"
                        onClick={() => closeMenu()}
                        className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-ink transition hover:bg-brand-soft"
                      >
                        Panel de administración
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-red transition hover:bg-brand-red-tint"
                      >
                        Cerrar sesión
                      </button>
                    </>
                  ) : (
                    <>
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
                      {user.role === 'CLIENT' && (
                        <Link
                          to={FAVORITES_PATH}
                          role="menuitem"
                          onClick={() => closeMenu()}
                          className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-ink transition hover:bg-brand-soft"
                        >
                          Mis Favoritos
                        </Link>
                      )}
                      {user.role === 'PROFESSIONAL' && (
                        <Link
                          to={PROFESSIONAL_QUOTATIONS_PATH}
                          role="menuitem"
                          onClick={() => closeMenu()}
                          className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-ink transition hover:bg-brand-soft"
                        >
                          Mis cotizaciones
                        </Link>
                      )}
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
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </nav>
      </PageContainer>
    </header>
  );
}
