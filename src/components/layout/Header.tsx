import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { useBackNavigation } from '../../hooks/useBackNavigation';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { toMediaSrc } from '../../utils/mediaUrl';
import { PageContainer } from '../ui/PageContainer';
import { LogoAnimado } from '../brand/LogoAnimado';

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
  const softTextTheme = isClientTheme ? 'text-brand-green' : 'text-brand-blue';
  const linkHoverTheme = isClientTheme ? 'hover:text-brand-green' : 'hover:text-brand-blue';
  const avatarTheme = isClientTheme ? 'bg-brand-green-dark' : 'bg-brand-cyan';
  const primaryCtaTheme = isClientTheme
    ? 'bg-brand-blue hover:bg-brand-blue-dark'
    : 'bg-brand-green hover:bg-brand-green-dark';
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { goBack } = useBackNavigation('/');
  // En la portada y en el login no hay a dónde volver.
  const showBackArrow = pathname !== '/' && pathname !== '/login';
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { isDarkMode, toggleTheme } = useTheme();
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
        <div className="flex min-w-0 items-center gap-3">
          {showBackArrow && (
            <button
              type="button"
              onClick={goBack}
              aria-label="Volver"
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <ArrowLeft size={17} aria-hidden="true" />
            </button>
          )}
          <Link to="/" className="flex flex-none items-center gap-2 transition-opacity hover:opacity-95">
            <LogoAnimado
              role={isClientTheme ? 'client' : 'professional'}
              scale={0.66}
              className="alt-logo--hide-word-xs"
            />
            <span className={`hidden text-sm sm:inline ${softTextTheme}`}>
              Marketplace de Servicios
            </span>
          </Link>
        </div>
        <nav className="flex items-center gap-2 text-sm sm:gap-4">
          <Link to="/" className={`hidden transition-colors sm:inline ${linkHoverTheme}`}>
            Inicio
          </Link>
          <button
            type="button"
            role="switch"
            aria-checked={isDarkMode}
            aria-label="Tema oscuro"
            title={isDarkMode ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            {isDarkMode ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
          </button>
          {!isInitializing && !isAuthenticated && (
            <>
              <Link
                to="/registro"
                className={`hide-below-420 whitespace-nowrap rounded-full px-3 py-2 font-bold text-white transition-colors sm:px-4 ${primaryCtaTheme}`}
              >
                Crear cuenta
              </Link>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="whitespace-nowrap rounded-full border border-white/70 px-3 py-2 font-bold text-white transition-colors hover:bg-white/10 sm:px-4"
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
                  className="absolute right-0 top-full z-50 mt-2 w-48 rounded-card border border-brand-line bg-white p-1.5 text-brand-ink shadow-lg"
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
                        className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-red transition hover:bg-brand-red-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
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
                      {user.roles && user.roles.length === 2 && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleSwitchRole}
                          disabled={isSwitchingRole}
                          className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-ink transition hover:bg-brand-soft disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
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
                        className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-red transition hover:bg-brand-red-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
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
