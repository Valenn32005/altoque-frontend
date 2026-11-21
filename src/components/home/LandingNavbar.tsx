import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { LogoAnimado } from '../brand/LogoAnimado';

/** Links cortos al centro: llevan a las secciones de la misma página. */
export const LANDING_NAV_LINKS: ReadonlyArray<{ label: string; href: string }> = [
  { label: 'Cómo funciona', href: '#como-funciona' },
  { label: 'Pago seguro', href: '#pago-resguardado' },
  { label: 'Profesionales', href: '#profesionales' },
  { label: 'Empezar', href: '#empezar' },
];

/** Scroll a partir del cual la barra pasa de transparente a fondo sólido. */
const SOLID_AFTER_PX = 24;

/**
 * Navbar fija y transparente sobre el hero; al hacer scroll toma fondo sólido con sombra suave.
 * En pantallas angostas los links se colapsan en un menú hamburguesa.
 */
export function LandingNavbar() {
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > SOLID_AFTER_PX);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMenuOpen]);

  const solid = isScrolled || isMenuOpen;
  const linkClass =
    'rounded-full px-3 py-2 text-sm font-semibold text-white/90 transition-colors hover:text-white';

  return (
    <header
      data-testid="landing-navbar"
      data-solid={solid}
      className={`fixed inset-x-0 top-0 z-40 text-white transition-[background-color,box-shadow] duration-200 ${
        solid ? 'bg-brand-blue shadow-[0_6px_24px_-10px_rgba(0,0,0,0.45)]' : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link to="/" className="flex flex-none items-center" aria-label="AlToque, inicio">
          <LogoAnimado role="professional" scale={0.66} className="alt-logo--hide-word-xs" />
        </Link>

        <nav aria-label="Secciones" className="hidden items-center gap-1 md:flex">
          {LANDING_NAV_LINKS.map(({ label, href }) => (
            <a key={href} href={href} className={linkClass}>
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={isDarkMode}
            aria-label="Tema oscuro"
            onClick={toggleTheme}
            className="flex h-10 w-10 items-center justify-center rounded-full text-white transition hover:bg-white/15"
          >
            {isDarkMode ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="landing-btn landing-btn-outline hidden !px-5 !py-2.5 text-white sm:inline-flex"
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={isMenuOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-white transition hover:bg-white/15 md:hidden"
          >
            {isMenuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <nav
          id="landing-mobile-menu"
          aria-label="Menú móvil"
          className="border-t border-white/20 px-4 pb-5 pt-3 md:hidden"
        >
          <ul className="m-0 grid list-none gap-1 p-0">
            {LANDING_NAV_LINKS.map(({ label, href }) => (
              <li key={href}>
                <a
                  href={href}
                  onClick={() => setIsMenuOpen(false)}
                  className="block rounded-xl px-3 py-3 text-base font-semibold text-white hover:bg-white/10"
                >
                  {label}
                </a>
              </li>
            ))}
            <li className="pt-2 sm:hidden">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="landing-btn landing-btn-outline w-full text-white"
              >
                Iniciar sesión
              </button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
