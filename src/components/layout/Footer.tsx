import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { BugReportModal } from '../reports/BugReportModal';
import { TERMS_AND_CONDITIONS_PATH } from '../../constants/routes';
import { PageContainer } from '../ui/PageContainer';

interface FooterProps {
  /**
   * `page` es el pie de ancho completo de las páginas públicas. `floating` es la
   * tarjeta flotante del dashboard: mismo margen, radio y sombra que la barra lateral.
   */
  variant?: 'page' | 'floating';
}

export function Footer({ variant = 'page' }: FooterProps) {
  const isFloating = variant === 'floating';
  const { isAuthenticated, user } = useAuth();
  // Identidad por rol: verde para el cliente; el resto conserva el azul de marca.
  const linkClass =
    user?.role === 'CLIENT'
      ? 'font-medium text-brand-green transition-colors hover:text-brand-green-dark hover:underline'
      : 'font-medium text-brand-blue transition-colors hover:text-brand-blue-dark hover:underline';
  const [isBugModalOpen, setIsBugModalOpen] = useState(false);

  return (
    <footer
      className={
        isFloating
          ? 'mx-4 mb-4 flex-shrink-0 rounded-[20px] bg-white py-3 shadow-[0_4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.45)]'
          : 'flex-shrink-0 border-t border-brand-line bg-white py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'
      }
    >
      <PageContainer
        padded
        className="flex flex-col items-center justify-between gap-1 text-center text-xs text-brand-muted sm:flex-row sm:text-left sm:text-sm"
      >
        <p>
          AlToque · Del boca a boca a encontrar, al toque, quién te lo resuelve.
        </p>
        <div className="flex items-center gap-4">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setIsBugModalOpen(true)}
              className={linkClass}
            >
              Reportar un problema
            </button>
          )}
          <Link
            to={TERMS_AND_CONDITIONS_PATH}
            className={linkClass}
          >
            Términos y Condiciones
          </Link>
        </div>
      </PageContainer>
      {isAuthenticated && (
        <BugReportModal isOpen={isBugModalOpen} onClose={() => setIsBugModalOpen(false)} />
      )}
    </footer>
  );
}
