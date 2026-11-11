import { Link } from 'react-router-dom';
import { TERMS_AND_CONDITIONS_PATH } from '../../constants/routes';
import { PageContainer } from '../ui/PageContainer';

export function Footer() {
  return (
    <footer className="flex-shrink-0 border-t border-brand-line bg-white py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <PageContainer padded className="flex flex-col items-center justify-between gap-1 text-center text-xs text-brand-muted sm:flex-row sm:text-left sm:text-sm">
        <p>
          AlToque · Del boca a boca a encontrar, al toque, quién te lo resuelve.
        </p>
        <Link
          to={TERMS_AND_CONDITIONS_PATH}
          className="font-medium text-brand-blue transition-colors hover:text-brand-blue-dark hover:underline"
        >
          Términos y Condiciones
        </Link>
      </PageContainer>
    </footer>
  );
}
