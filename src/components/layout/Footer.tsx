import { Link } from 'react-router-dom';
import { TERMS_AND_CONDITIONS_PATH } from '../../constants/routes';

export function Footer() {
  return (
    <footer className="border-t border-brand-line bg-white py-7">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-center text-sm text-brand-muted sm:flex-row sm:text-left">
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
