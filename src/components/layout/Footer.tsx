import { Link } from 'react-router-dom';
import { TERMS_AND_CONDITIONS_PATH } from '../../constants/routes';

interface FooterProps {
  /**
   * `page` es el pie de ancho completo de las páginas públicas. `floating` es la
   * tarjeta flotante del dashboard: mismo margen, radio y sombra que la barra lateral.
   */
  variant?: 'page' | 'floating';
}

export function Footer({ variant = 'page' }: FooterProps) {
  const isFloating = variant === 'floating';

  return (
    <footer
      className={
        isFloating
          ? 'mx-4 mb-4 flex-shrink-0 rounded-[20px] bg-white py-3 shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.45)]'
          : 'flex-shrink-0 border-t border-brand-line bg-white py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'
      }
    >
      <div
        className={`mx-auto flex flex-col items-center justify-between gap-1 px-4 text-center text-xs text-brand-muted sm:flex-row sm:text-left sm:text-sm ${
          isFloating ? 'px-6' : 'max-w-7xl'
        }`}
      >
        <p>
          AlToque · Del boca a boca a encontrar, al toque, quién te lo resuelve.
        </p>
        <Link
          to={TERMS_AND_CONDITIONS_PATH}
          className="font-medium text-brand-blue transition-colors hover:text-brand-blue-dark hover:underline"
        >
          Términos y Condiciones
        </Link>
      </div>
    </footer>
  );
}
