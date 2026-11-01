import { Link } from 'react-router-dom';
import { TERMS_AND_CONDITIONS_PATH } from '../../constants/routes';

export function Footer() {
  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-brand-line bg-white py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-1 px-4 text-center text-xs text-brand-muted sm:flex-row sm:text-left sm:text-sm">
        <p>
          AlToque · Del boca a boca a encontrar, al toque, quién te lo resuelve.
          {' '}Los perfiles, precios y distancias son de ejemplo.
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
